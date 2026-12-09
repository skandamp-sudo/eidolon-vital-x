"""Bounded local research histories. Read source observations only after verifying membership."""

from __future__ import annotations

import csv
import hashlib
import io
import json
import os
import re
import secrets
from collections import OrderedDict
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from threading import RLock
from time import monotonic
from typing import Any

import numpy as np
from fastapi import HTTPException

from vitalx.data.schema import EXPECTED_COLUMNS, FEATURES, HOSPITAL_SETS
from vitalx.guard.engine import GuardEngine, detect_stale

MODEL = "hgb-fa94417d2666aacf"
MAX_BYTES = 48 * 1024
MAX_HOURS = 96
SPLIT_SHA = "f87315d69cb492612aecbee817efc225b8aeb1bfed57c464ff66af6e8f3a4017"
RAW_SHA = "d466c1b25e16c51770484087ec121612b0a8922b5c461d4450df1df2e9ca60f7"
INVENTORY_SHA = "74d27f97855711616c103beea04647cdb30c3bfe8821f083ccded73d1bcd5389"
UNITS = (
    "bpm",
    "%",
    "degC",
    "mmHg",
    "mmHg",
    "mmHg",
    "breaths/min",
    "mmHg",
    "mmol/L",
    "mmol/L",
    "%",
    "pH",
    "mmHg",
    "%",
    "IU/L",
    "mg/dL",
    "IU/L",
    "mg/dL",
    "mmol/L",
    "mg/dL",
    "mg/dL",
    "mg/dL",
    "mg/dL",
    "mmol/dL",
    "mg/dL",
    "mmol/L",
    "mg/dL",
    "ng/mL",
    "%",
    "g/dL",
    "s",
    "10^3/uL",
    "mg/dL",
    "10^3/uL",
    "years",
    "0/1",
    "0/1",
    "0/1",
    "h",
    "h",
)
FIELDS = dict(zip(FEATURES, UNITS, strict=True))
SYN_HEADER = ["Synthetic", *(f"{n}[{u}]" for n, u in FIELDS.items())]
CHANNELS = ("HR", "O2Sat", "Temp", "SBP", "MAP", "Resp")
LOCK = RLock()
SYNTHETIC: OrderedDict[str, tuple[float, np.ndarray]] = OrderedDict()


def pinned(path: Path, expected: str, limit: int) -> bytes:
    with path.open("rb") as f:
        data = f.read(limit + 1)
    if len(data) > limit or hashlib.sha256(data).hexdigest() != expected:
        raise ValueError("Source fingerprint mismatch")
    return data


def verified_inventory(path: Path) -> bytes:
    # Download status describes this installation. All inventory fields identifying
    # files and their bytes must match the recorded official inventory.
    with path.open("rb") as handle:
        raw = handle.read(12_000_001)
    if len(raw) > 12_000_000:
        raise ValueError("Source inventory exceeds limit")
    if hashlib.sha256(raw).hexdigest() == RAW_SHA:
        return raw
    canonical = re.sub(rb",(?:cached|downloaded)\r?\n", b",ok\n", raw)
    if hashlib.sha256(canonical).hexdigest() != INVENTORY_SHA:
        raise ValueError("Source fingerprint mismatch")
    return raw


def check_model(root: Path) -> None:
    pins = json.loads((Path(__file__).resolve().parents[3] / "cloud/model-files.json").read_text())
    for name in ("model.joblib", "metadata.json", "policy.json"):
        sha, size = pins[name]
        pinned(root / MODEL / name, sha, size)


def parse_table(content: str, synthetic: bool) -> np.ndarray:
    if len(content.encode()) > MAX_BYTES:
        raise ValueError("File exceeds 48 KiB")
    sep = "|" if not synthetic and "|" in content.partition("\n")[0] else ","
    rows = csv.reader(io.StringIO(content), delimiter=sep, strict=True)
    if next(rows, []) != (SYN_HEADER if synthetic else list(EXPECTED_COLUMNS)):
        raise ValueError("Header, units or column order do not match the template")
    values: list[list[float]] = []
    for hour, row in enumerate(rows, 1):
        if hour > MAX_HOURS or len(row) != 41:
            raise ValueError("Expected 1–96 hourly rows with the exact column count")
        if synthetic and row[0] != "1":
            raise ValueError("Synthetic rows require the Synthetic marker 1")
        numbers = []
        for token in row[1:] if synthetic else row:
            if token in ("", "NaN"):
                numbers.append(float("nan"))
            elif len(token) <= 24 and re.fullmatch(
                r"[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d{1,3})?", token
            ):
                value = float(token)
                if not np.isfinite(value) or abs(value) > 1e9:
                    raise ValueError("Non-finite or out-of-range number")
                numbers.append(value)
            else:
                raise ValueError("Only numbers, blank cells and NaN are allowed")
        if synthetic:
            numbers.append(float("nan"))
        start = 1 if synthetic else (values[0][-2] if values else numbers[-2])
        if not (
            numbers[-2].is_integer() and 1 <= numbers[-2] <= 400 and numbers[-2] == start + hour - 1
        ):
            raise ValueError("ICULOS must contain consecutive recorded ICU hours")
        if synthetic:
            for (name, unit), val in zip(FIELDS.items(), numbers):
                if not np.isfinite(val):
                    continue
                if (
                    (val < 0 and name not in {"BaseExcess", "HospAdmTime"})
                    or (unit == "0/1" and val not in (0, 1))
                    or (unit == "%" and not 0 <= val <= 100)
                    or (name == "Temp" and not 0 <= val <= 60)
                    or (name == "Age" and not 0 <= val <= 120)
                    or (name == "pH" and not 0 <= val <= 14)
                ):
                    raise ValueError(f"Hour {hour}: check {name} in {unit}")
        values.append(numbers)
    if not values:
        raise ValueError("Provide at least one observation hour")
    data = np.array(values, dtype=np.float64)
    if synthetic and not np.isfinite(data[:, :34]).any():
        raise ValueError("Enter at least one observed vital or laboratory measurement")
    return data


def signature(rows: np.ndarray) -> str:
    return hashlib.sha256(rows.astype("<f8").tobytes()).hexdigest()


@dataclass
class Stay:
    ref: str
    path: Path
    rows: np.ndarray
    details: dict[str, Any]


@lru_cache(maxsize=1)
def library(root: Path) -> dict[str, Stay]:
    split = pinned(root / "processed/split_manifest.csv", SPLIT_SHA, 8_000_000)
    raw = verified_inventory(root / "raw/MANIFEST.csv")
    hashes = {
        (r["set_dir"], r["name"]): r["sha256"] for r in csv.DictReader(io.StringIO(raw.decode()))
    }
    found: dict[str, Stay] = {}
    counts = {key: 0 for key in HOSPITAL_SETS}
    for r in csv.DictReader(io.StringIO(split.decode())):
        if r["split"] != "calibration":
            continue
        ref = r["patient_id"]
        if not re.fullmatch(r"[AB]-p\d{6}", ref):
            raise ValueError("Invalid manifest reference")
        hospital, name = ref.split("-")
        if counts[hospital] >= 48:
            continue
        folder, filename = HOSPITAL_SETS[hospital], name + ".psv"
        path = root / "raw" / folder / filename
        if path.stat().st_size > MAX_BYTES:
            continue
        blob = pinned(path, hashes[(folder, filename)], MAX_BYTES)
        if not 1 <= len(blob.splitlines()) - 1 <= MAX_HOURS:
            continue
        rows = parse_table(blob.decode("ascii"), False)
        key = signature(rows)
        available = {m: int(np.isfinite(rows[:, FEATURES.index(m)]).sum()) for m in CHANNELS}
        engine = GuardEngine()
        events = {f.kind.value for f in engine.assess(rows) if f.measurement in CHANNELS}
        if "stale" not in events and any(
            f.measurement in CHANNELS
            for end in range(1, len(rows))
            for f in detect_stale(rows[:end], engine.config)
        ):
            events.add("stale")
        found[key] = Stay(
            ref,
            path,
            rows,
            {
                "reference": ref,
                "key": key,
                "hours": len(rows),
                "available": available,
                "events": sorted(events),
            },
        )
        counts[hospital] += 1
        if all(count == 48 for count in counts.values()):
            break
    return found


def catalog() -> dict[str, Stay]:
    root = os.getenv("VITALX_STUDIO_SOURCE")
    if not root:
        raise HTTPException(503, "Configure the local calibration source to use the library")
    try:
        with LOCK:
            return library(Path(root))
    except (ValueError, KeyError, OSError, csv.Error):
        raise HTTPException(
            503, "Calibration library unavailable or fingerprint mismatch"
        ) from None


def retain(rows: np.ndarray) -> str:
    with LOCK:
        now = monotonic()
        while SYNTHETIC and (len(SYNTHETIC) >= 16 or next(iter(SYNTHETIC.values()))[0] <= now):
            SYNTHETIC.popitem(last=False)
        ref = "LW-S-" + secrets.token_hex(16)
        SYNTHETIC[ref] = (now + 3600, rows)
        return ref


def resolve(ref: str) -> tuple[np.ndarray, str]:
    if os.getenv("VITALX_STUDIO_LOCAL") != "1":
        raise HTTPException(404, "Unknown research history")
    if ref.startswith("LW-H-"):
        stay = next((s for s in catalog().values() if s.ref == ref[5:]), None)
        if stay:
            return stay.rows, "historical"
    else:
        with LOCK:
            cached = SYNTHETIC.get(ref)
            if cached and cached[0] > monotonic():
                return cached[1], "synthetic"
            SYNTHETIC.pop(ref, None)
    raise HTTPException(404, "History unavailable. Open it again in Data Studio.")
