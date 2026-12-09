"""Single-writer, durable SQLite evaluation ledger, reserved before observation access."""

import errno
import sys
import json
import sqlite3
from contextlib import closing, contextmanager
from pathlib import Path


@contextmanager
def reserve(directory: Path, identity: str, resume: bool):
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    with (directory / "execution.lock").open("a+b") as lock:
        if sys.platform == "win32":
            import msvcrt
            lock.seek(0)
            try:
                msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
            except OSError as exc:
                if exc.errno == errno.EACCES:
                    raise BlockingIOError("evaluation already reserved") from exc
                raise
        else:
            import fcntl
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        with closing(sqlite3.connect(directory / "run.sqlite")) as db:
            db.execute("PRAGMA synchronous=FULL")
            with db:
                db.execute(
                    "CREATE TABLE IF NOT EXISTS run (id INTEGER PRIMARY KEY CHECK(id=1),"
                    " identity TEXT NOT NULL, state TEXT NOT NULL)"
                )
                db.execute(
                    "CREATE TABLE IF NOT EXISTS patients (ref TEXT PRIMARY KEY, record TEXT NOT NULL)"
                )
                row = db.execute("SELECT identity,state FROM run WHERE id=1").fetchone()
                if row is None:
                    if resume:
                        raise PermissionError("no existing reservation to resume")
                    db.execute("INSERT INTO run VALUES(1,?,'reserved')", (identity,))
                elif row != (identity, "reserved") or not resume:
                    raise PermissionError("completed, changed or already reserved evaluation")
            try:
                yield db
            except (AssertionError, ValueError):
                with db:
                    db.execute("UPDATE run SET state='scientific-stop' WHERE id=1")
                raise


def checkpoint(db, ref, record):
    with db:
        db.execute(
            "INSERT INTO patients VALUES(?,?)",
            (ref, json.dumps(record, allow_nan=False, separators=(",", ":"))),
        )
