"""Download the PhysioNet/CinC Challenge 2019 training data (v1.0.0) into data/raw/.

PhysioNet distributes this dataset as individual .psv files, not archives. Each file is
listed from PhysioNet's official open-data S3 bucket (named on the dataset page), downloaded,
and checked against the MD5 in the listing before it is kept. Object keys are validated against
a strict pattern so no path outside data/raw/ can be written.

Usage:  python -m vitalx.data.acquire [--workers 12]
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import http.client
import json
import re
import sys
import threading
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import UTC, datetime
from pathlib import Path

from vitalx.data.paths import raw_dir

DATASET_PAGE = "https://physionet.org/content/challenge-2019/1.0.0/"
CANONICAL_FILES = "https://physionet.org/files/challenge-2019/1.0.0/"
BUCKET = "https://physionet-open.s3.amazonaws.com/"
PREFIX = "challenge-2019/1.0.0/training/"
KEY_PATTERN = re.compile(r"^challenge-2019/1\.0\.0/training/(training_set[AB])/(p\d{6}\.psv)$")
S3_NS = "{http://s3.amazonaws.com/doc/2006-03-01/}"
USER_AGENT = "vitalx-data-acquire/0.1"


def _get(url: str, timeout: float = 60, retries: int = 5) -> bytes:
    """GET with exponential backoff on network errors (dropped TLS connections, timeouts)."""
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    for attempt in range(retries):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read()
        except OSError:  # URLError, TimeoutError, ConnectionError are OSError subclasses
            if attempt == retries - 1:
                raise
            time.sleep(2**attempt)
    raise AssertionError("unreachable")


def list_objects() -> tuple[list[dict], list[str]]:
    """All objects under the training prefix: (valid .psv entries, rejected keys)."""
    entries: list[dict] = []
    rejected: list[str] = []
    token: str | None = None
    while True:
        params = {"list-type": "2", "prefix": PREFIX, "max-keys": "1000"}
        if token:
            params["continuation-token"] = token
        root = ET.fromstring(_get(BUCKET + "?" + urllib.parse.urlencode(params)))
        for c in root.iter(S3_NS + "Contents"):
            key = c.findtext(S3_NS + "Key", "")
            m = KEY_PATTERN.match(key)
            if not m:
                rejected.append(key)
                continue
            entries.append({
                "key": key,
                "set_dir": m.group(1),
                "name": m.group(2),
                "size": int(c.findtext(S3_NS + "Size", "0")),
                "md5": c.findtext(S3_NS + "ETag", "").strip('"'),
            })
        print(f"  listed {len(entries)} files", flush=True)
        if root.findtext(S3_NS + "IsTruncated") != "true":
            break
        token = root.findtext(S3_NS + "NextContinuationToken")
    return entries, rejected


_local = threading.local()


def _get_keepalive(key: str, timeout: float = 60) -> bytes:
    """GET one bucket object over this thread's persistent HTTPS connection.

    Reusing the connection avoids a TCP + TLS handshake (about 3 s here) per file."""
    conn = getattr(_local, "conn", None)
    if conn is None:
        conn = _local.conn = http.client.HTTPSConnection(
            urllib.parse.urlsplit(BUCKET).netloc, timeout=timeout)
    try:
        conn.request("GET", "/" + urllib.parse.quote(key), headers={"User-Agent": USER_AGENT})
        resp = conn.getresponse()
        body = resp.read()
    except (OSError, http.client.HTTPException):
        conn.close()
        _local.conn = None
        raise
    if resp.status != 200:
        raise OSError(f"HTTP {resp.status}")
    return body


def load_listing(root: Path) -> tuple[list[dict], list[str]]:
    """Listing cached in data/raw/.listing.json so a resumed run skips the slow relisting."""
    cache = root / ".listing.json"
    if cache.exists():
        d = json.loads(cache.read_text())
        return d["entries"], d["rejected"]
    entries, rejected = list_objects()
    cache.write_text(json.dumps({"entries": entries, "rejected": rejected}))
    return entries, rejected


def safe_target(root: Path, set_dir: str, name: str) -> Path:
    target = (root / set_dir / name).resolve()
    if not target.is_relative_to(root.resolve()):
        raise ValueError(f"unsafe path rejected: {set_dir}/{name}")
    return target


def fetch_one(entry: dict, root: Path, retries: int = 4) -> dict:
    target = safe_target(root, entry["set_dir"], entry["name"])
    if target.exists():
        data = target.read_bytes()
        if hashlib.md5(data).hexdigest() == entry["md5"]:
            return {**entry, "sha256": hashlib.sha256(data).hexdigest(), "status": "cached"}
    for attempt in range(retries):
        try:
            data = _get_keepalive(entry["key"])
            if len(data) != entry["size"] or hashlib.md5(data).hexdigest() != entry["md5"]:
                raise ValueError("size or MD5 mismatch")
            target.parent.mkdir(parents=True, exist_ok=True)
            tmp = target.with_suffix(".part")
            tmp.write_bytes(data)
            tmp.replace(target)
            return {**entry, "sha256": hashlib.sha256(data).hexdigest(), "status": "downloaded"}
        except Exception as exc:  # noqa: BLE001 - reported per file, never silently dropped
            if attempt == retries - 1:
                return {**entry, "sha256": "", "status": f"failed: {exc}"}
            time.sleep(2**attempt)
    raise AssertionError("unreachable")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--workers", type=int, default=24)
    args = ap.parse_args(argv)

    root = raw_dir()
    root.mkdir(parents=True, exist_ok=True)
    started = datetime.now(UTC)
    entries, rejected = load_listing(root)
    print(f"listed {len(entries)} .psv objects ({len(rejected)} other keys ignored)", flush=True)

    results: list[dict] = []
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        futures = [pool.submit(fetch_one, e, root) for e in entries]
        for i, fut in enumerate(as_completed(futures), 1):
            results.append(fut.result())
            if i % 2000 == 0:
                print(f"  {i}/{len(entries)}", flush=True)

    results.sort(key=lambda r: r["key"])
    failed = [r for r in results if r["status"].startswith("failed")]
    with open(root / "MANIFEST.csv", "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=["set_dir", "name", "size", "md5", "sha256", "status"])
        w.writeheader()
        for r in results:
            w.writerow({k: r[k] for k in w.fieldnames})

    per_set = {s: sum(1 for r in results if r["set_dir"] == s and not r["status"].startswith("failed"))
               for s in ("training_setA", "training_setB")}
    manifest_sha = hashlib.sha256((root / "MANIFEST.csv").read_bytes()).hexdigest()
    provenance = {
        "dataset": "Early Prediction of Sepsis from Clinical Data: PhysioNet/CinC Challenge 2019",
        "version": "1.0.0",
        "doi": "10.13026/v64v-d857",
        "dataset_page": DATASET_PAGE,
        "canonical_files_url": CANONICAL_FILES + "training/",
        "download_source": BUCKET + PREFIX,
        "license_page_states": "Creative Commons Attribution 4.0 International",
        "license_file": CANONICAL_FILES + "LICENSE.txt",
        "license_file_states": "Open Database License (ODbL)",
        "acquired_at_utc": started.isoformat(timespec="seconds"),
        "files_listed": len(entries),
        "files_verified": len(results) - len(failed),
        "files_failed": len(failed),
        "files_per_set": per_set,
        "bytes_total": sum(r["size"] for r in results),
        "integrity": "per-file MD5 from the official S3 listing; SHA-256 recorded in MANIFEST.csv",
        "manifest_sha256": manifest_sha,
        "rejected_keys": rejected,
    }
    (root / "PROVENANCE.json").write_text(json.dumps(provenance, indent=2) + "\n")
    print(json.dumps({k: provenance[k] for k in
                      ("files_listed", "files_verified", "files_failed", "files_per_set")}))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
