"""Offline Equilibrium experiment. Development entry point opens calibration stays only."""

import hashlib
import json
import re
from collections import Counter
from time import perf_counter

import numpy as np
from calibration_comparison import MODELS, ROOT, digest, read_checked
from vitalx.core.artifacts import load_model, models_dir
from vitalx.core.features import patient_features
from vitalx.data.features import LABEL_IDX
from vitalx.data.ingest import parse_psv_text
from vitalx.data.schema import EXPECTED_COLUMNS, HOSPITAL_SETS, TIME_COLUMN
from vitalx.guard.engine import GuardEngine
from vitalx.lab.faults import apply_fault
from vitalx.lab.scenarios import PANEL_MEASUREMENTS, default_panel

PROTOCOL = "4cb81a87f87b67a2e6c50f80a91fb2af3733158447f96ad4a66f99eabeb6c224"
PINS = {
    "docs/EQUILIBRIUM-PROTOCOL.md": PROTOCOL,
    "docs/EVALUATION_PROTOCOL.md": "38e745b190b87bee586fd00d5f91ca32362c01db9366d9f2a5a9ccbcee00b0cf",
    "data/processed/split_manifest.csv": "f87315d69cb492612aecbee817efc225b8aeb1bfed57c464ff66af6e8f3a4017",
    "data/raw/MANIFEST.csv": "d466c1b25e16c51770484087ec121612b0a8922b5c461d4450df1df2e9ca60f7",
}
POLICIES = [
    "eff4f12e4b959ad91a0eedb5cd947dfd88e70592503e3ae6f347f0fcc3fb1204",
    "7feb32d0ba6da5b9716dfa9bcc0e87e431394b68f9b1a1a34a3525425f7c1ab3",
]
METADATA = [
    "8c5fcae90ae424a80af217023ecc79357e8e455bfebf751b772ae857df4a662d",
    "4af1b81f3165a07c9a719c7ed91ba01543532157c7cc565b797ff195d4257ab1",
]
for (name, binary), policy, meta in zip(
    MODELS.items(), POLICIES, METADATA, strict=True
):
    for file, checksum in [
        ("model.joblib", binary),
        ("policy.json", policy),
        ("metadata.json", meta),
    ]:
        PINS[f"models/{name}/{file}"] = checksum


def inputs(split):
    if models_dir().resolve() != (ROOT / "models").resolve():
        raise ValueError("unexpected model directory")
    for path, checksum in PINS.items():
        if digest(ROOT / path) != checksum:
            raise ValueError(f"fingerprint mismatch: {path}")

    def inventory(path):
        return read_checked(ROOT / path, PINS[path])

    rows = inventory("data/processed/split_manifest.csv")
    if len({r["patient_id"] for r in rows}) != len(rows) or Counter(
        r["split"] for r in rows
    ) != {"train": 28235, "calibration": 6050, "test": 6051}:
        raise ValueError("unexpected partition inventory")
    patients = {r["patient_id"]: r for r in rows if r["split"] == split}
    hashes = {
        (r["set_dir"], r["name"]): r["sha256"]
        for r in inventory("data/raw/MANIFEST.csv")
    }
    return patients, hashes


def read_stay(ref, patients, hashes):
    if ref not in patients or not re.fullmatch(r"[AB]-p\d{6}", ref):
        raise ValueError("patient outside selected split")
    hospital, stem = ref.split("-")
    folder, name = HOSPITAL_SETS[hospital], stem + ".psv"
    data = (ROOT / "data/raw" / folder / name).read_bytes()
    if hashlib.sha256(data).hexdigest() != hashes[folder, name]:
        raise ValueError("source fingerprint mismatch")
    record = parse_psv_text(data.decode(), ref, hospital)
    if not record.usable or int(record.values[:, LABEL_IDX].max()) != int(
        patients[ref]["sepsis"]
    ):
        raise ValueError("source and split metadata disagree")
    return record.values


def key(ref, salt="sample"):
    return hashlib.sha256(f"eq1-{salt}/{ref}".encode()).hexdigest()


def panel(model, history):
    start = perf_counter()
    hour = int(history[-1, EXPECTED_COLUMNS.index(TIME_COLUMN)])
    faults = default_panel(hour)
    features = [patient_features(history)[-1]]
    features.extend(patient_features(apply_fault(history, f))[-1] for f in faults)
    risks = model.predict_features(np.stack(features))
    cost = (perf_counter() - start) * 1000
    start = perf_counter()
    flagged = {f.measurement for f in GuardEngine().assess(history) if f.hour == hour}
    return {
        "y": int(history[-1, LABEL_IDX]),
        "base": float(risks[0]) if np.isfinite(risks[0]) else None,
        "scores": [float(v) if np.isfinite(v) else None for v in risks[1:]],
        "flags": [f.measurement in flagged for f in faults],
        "panel_ms": cost,
        "guard_ms": (perf_counter() - start) * 1000,
    }


def interval(num, den, draws):
    def ratio(a, b):
        return float(a / b) if b else None

    a, b = num[draws].sum(axis=1), den[draws].sum(axis=1)
    ok = b > 0
    return {
        "point": ratio(num.sum(), den.sum()),
        "defined_draws": int(ok.sum()),
        "ci95": np.quantile(a[ok] / b[ok], [0.025, 0.975]).tolist()
        if ok.any()
        else None,
    }


def compare(records, threshold, margin, names, stratify=False):
    refs = sorted(records, key=key)
    rows = [records[r] for r in refs]
    n = len(rows)
    y = np.array([r["y"] for r in rows])
    base = np.array([r["base"] for r in rows], dtype=float)
    scores = np.array([r["scores"] for r in rows], dtype=float)
    valid = np.isfinite(scores) & np.isfinite(base[:, None])
    missing = ~valid.all(axis=1)
    crosses = ((base[:, None] >= threshold) != (scores >= threshold)) & valid
    wrong = ((scores >= threshold) != y[:, None]) & valid
    induced = wrong & crosses
    spread = np.ptp(np.column_stack((base, scores)), axis=1)
    flags = np.array([r["flags"] for r in rows])
    rng = np.random.default_rng(42)
    groups = [np.arange(n)]
    if stratify:
        strata = np.array([r["ever_septic"] for r in rows])
        groups = [np.flatnonzero(strata == i) for i in (0, 1)]
    draws = np.column_stack(
        [rng.choice(g, (1000, len(g)), replace=True) for g in groups]
    )
    result = {}
    for name in names:
        start = perf_counter()
        if name == "A":
            review = missing | crosses.any(axis=1) | (spread >= margin)
        elif name == "B":
            review = missing | crosses.any(axis=1)
        elif name == "C":
            review = missing | (crosses & flags).any(axis=1)
        else:
            budget = int(name[1:]) * n // 100
            order = np.lexsort((np.arange(n), -spread, -crosses.sum(axis=1), ~missing))
            review = missing.copy()
            review[order[:budget]] = True
        rule_ms = (perf_counter() - start) * 1000
        result[name] = {
            "requests": int(review.sum()),
            "flagged": int(induced[review].sum()),
            "missed": int(induced[~review].sum()),
            "retained_errors": int(wrong[~review].sum()),
            "retained_scorable": int(valid[~review].sum()),
            "rule_ms_per_batch": rule_ms,
            "burden": interval(review, np.ones(n), draws),
            "coverage": interval(~review, np.ones(n), draws),
            "capture": interval(induced.sum(1) * review, induced.sum(1), draws),
            "selective_error": interval(
                wrong.sum(1) * ~review, valid.sum(1) * ~review, draws
            ),
        }
    # Mirror the deployed alphabetical tie-break among measured channels.
    channels = np.array(PANEL_MEASUREMENTS)
    order = np.argsort(channels)
    complete = ~missing
    shifts = abs(scores[complete] - base[complete, None]).reshape(-1, 6, 6).max(axis=2)
    highest = channels[order][np.argmax(shifts[:, order], axis=1)]
    return {
        "stays": n,
        "hospital_counts": dict(Counter(r[0] for r in refs)),
        "septic_stays": sum(r["ever_septic"] for r in rows),
        "positive_hours": int(y.sum()),
        "faults": int(scores.size),
        "unscorable": int((~valid).sum()),
        "induced": int(induced.sum()),
        "width_quartiles": np.quantile(spread[complete], [0.25, 0.5, 0.75]).tolist()
        if complete.any()
        else None,
        "top_measurement": dict(Counter(highest.tolist())),
        "policies": result,
        "median_panel_ms": float(np.median([r["panel_ms"] for r in rows])),
        "median_guard_ms": float(np.median([r["guard_ms"] for r in rows])),
    }


def development():
    patients, hashes = inputs("calibration")
    previous = read_checked(
        ROOT / "artifacts/round1/processed/split_manifest.csv",
        "52e5a5ff02bd863fcde9aee220fb03e311b6790e70c47f57619be4723646e8e3",
    )
    refs = sorted(patients.keys() - {r["patient_id"] for r in previous}, key=key)[:600]
    name = list(MODELS)[1]
    model = load_model(name)[0]
    policy = json.loads((ROOT / "models" / name / "policy.json").read_text())
    records = {}
    for ref in refs:
        data = read_stay(ref, patients, hashes)
        row = int(key(ref, "hour"), 16) % len(data)
        records[ref] = dict(
            **panel(model, data[: row + 1]), ever_septic=int(patients[ref]["sepsis"])
        )
    result = compare(
        records,
        policy["threshold"],
        policy["instability_delta"],
        ["A", "B", "C", "D10", "D25"],
    )
    a = result["policies"]["A"]
    eligible = []
    for rule, r in list(result["policies"].items())[1:]:
        if (
            a["requests"] - r["requests"] >= 0.1 * len(refs)
            and r["capture"]["point"] is not None
            and r["capture"]["point"] >= 0.95
            and r["capture"]["ci95"][0] >= 0.90
            and r["selective_error"]["point"] is not None
            and a["selective_error"]["point"] is not None
            and r["selective_error"]["point"] <= a["selective_error"]["point"] + 0.02
        ):
            eligible.append(rule)
    result["selected"] = min(
        eligible, key=lambda k: result["policies"][k]["requests"], default=None
    )
    result["protocol_sha256"] = PROTOCOL
    return result


if __name__ == "__main__":
    print(json.dumps(development(), indent=2, allow_nan=False))
