"""Aggregate-only engineering comparison on the pinned Round 1 calibration sample."""

import csv
import hashlib
import json
import os
import re
import sys
import tempfile
from collections import Counter
from pathlib import Path
from time import perf_counter

import numpy as np
from sklearn.metrics import confusion_matrix, precision_recall_curve, roc_curve
from vitalx.core.artifacts import load_model, models_dir
from vitalx.core.features import patient_features
from vitalx.core.metrics import summarize
from vitalx.data.features import LABEL_IDX
from vitalx.data.ingest import parse_psv_file
from vitalx.data.schema import EXPECTED_COLUMNS, HOSPITAL_SETS, TIME_COLUMN
from vitalx.evidence.evaluate import patient_level
from vitalx.lab.faults import apply_fault
from vitalx.lab.scenarios import PANEL_MEASUREMENTS, TEMPLATES, default_panel

ROOT = Path(__file__).resolve().parents[1]
MODELS = {
    "logistic-c4ee42bdf6e43ebe": "656af6e6cc823d57af045d57c58f746b6055e920e6b45258bbd502c8e79d1b1f",
    "hgb-fa94417d2666aacf": "0977b94c2640f3d8a8f5ff9e3aff93caa4c3d8b710a4951634314af8f504aea8",
}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_checked(path, expected):
    if digest(path) != expected:
        raise ValueError("unrecognized input fingerprint")
    with path.open(newline="") as stream:
        return list(csv.DictReader(stream))


def metrics(y, p, threshold):
    if not len(y):
        return {"n": 0}
    tn, fp, fn, tp = map(
        int, confusion_matrix(y, p >= threshold, labels=[0, 1]).ravel()
    )

    def ratio(a, b):
        return a / b if b else None

    return {
        "n": len(y),
        "tn": tn,
        "fp": fp,
        "fn": fn,
        "tp": tp,
        "sensitivity": ratio(tp, tp + fn),
        "specificity": ratio(tn, tn + fp),
        "precision": ratio(tp, tp + fp),
        "f1": ratio(2 * tp, 2 * tp + fp + fn),
        **(summarize(y, p) if len(np.unique(y)) == 2 else {}),
    }


def score_stay(history, models, check_reference):
    x = patient_features(history)
    lr_scores = models[0].predict_features(x)
    start = perf_counter()
    hgb_scores = models[1].predict_features(x)
    prediction_ms = (perf_counter() - start) * 1000
    hour = int(history[-1, EXPECTED_COLUMNS.index(TIME_COLUMN)])
    faults = default_panel(hour)
    start = perf_counter()
    altered = [patient_features(apply_fault(history, fault))[-1] for fault in faults]
    scores = models[1].predict_features(np.stack(altered))
    sweep_ms = (perf_counter() - start) * 1000
    if check_reference:
        np.testing.assert_allclose(
            scores,
            [models[1].predict_hourly(apply_fault(history, f))[-1] for f in faults],
            atol=1e-12,
        )
    return lr_scores, hgb_scores, scores, prediction_ms, sweep_ms


def run():
    manifest = read_checked(
        ROOT / "data/processed/split_manifest.csv",
        "f87315d69cb492612aecbee817efc225b8aeb1bfed57c464ff66af6e8f3a4017",
    )
    partition = {r["patient_id"]: r["split"] for r in manifest}
    assert len(partition) == len(manifest) == 40336
    counts = Counter(partition.values())
    assert counts == {"train": 28235, "calibration": 6050, "test": 6051}
    refs = read_checked(
        ROOT / "artifacts/round1/processed/split_manifest.csv",
        "52e5a5ff02bd863fcde9aee220fb03e311b6790e70c47f57619be4723646e8e3",
    )
    assert len({r["patient_id"] for r in refs}) == len(refs) == 24
    models, policies = [], []
    if models_dir().resolve() != (ROOT / "models").resolve():
        raise ValueError("comparison requires the pinned local artifacts")
    for name, fingerprint in MODELS.items():
        path = ROOT / "models" / name
        if digest(path / "model.joblib") != fingerprint:
            raise ValueError("frozen artifact mismatch")
        model, meta = load_model(name)
        assert meta["artifact_sha256"] == fingerprint and meta["model_id"] == name
        policy = json.loads((path / "policy.json").read_text())
        assert policy == json.loads(
            (ROOT / "experiments/results" / (name + ".policy.json")).read_text()
        )
        models.append(model)
        policies.append(policy)
    t = policies[1]["threshold"]
    assert t == 0.0166358595194085 and policies[1]["instability_delta"] == 0.019253
    labels, clean, damaged, sweeps, predictions = [], [[], []], [], [], []
    raw = read_checked(
        ROOT / "data/raw/MANIFEST.csv",
        "d466c1b25e16c51770484087ec121612b0a8922b5c461d4450df1df2e9ca60f7",
    )
    raw_hash = {(row["set_dir"], row["name"]): row["sha256"] for row in raw}
    dependencies = sorted((ROOT / "backend/src/vitalx").rglob("*.py"))
    key = hashlib.sha256(
        "".join(
            digest(p) for p in [Path(__file__), *dependencies, ROOT / "backend/uv.lock"]
        ).encode()
    ).hexdigest()
    cache = ROOT / "artifacts/omega-calibration" / key
    cache.mkdir(mode=0o700, parents=True, exist_ok=True)
    for index, r in enumerate(refs):
        ref = r["patient_id"]
        if partition.get(ref) != "calibration" or not re.fullmatch(r"[AB]-p\d{6}", ref):
            raise ValueError("sample outside the calibration partition")
        hospital, patient = ref.split("-")
        folder, filename = HOSPITAL_SETS[hospital], patient + ".psv"
        source = ROOT / "data/raw" / folder / filename
        if digest(source) != raw_hash[(folder, filename)]:
            raise ValueError("calibration record checksum mismatch")
        record = parse_psv_file(source, hospital)
        history = record.values
        assert record.usable and history is not None
        labels.append(history[:, LABEL_IDX].astype(int))
        saved = cache / f"{index}.npz"
        if not saved.exists():
            values = score_stay(history, models, index == 0)
            with tempfile.NamedTemporaryFile(dir=cache, delete=False) as temp:
                np.savez(
                    temp,
                    lr=values[0],
                    hgb=values[1],
                    panel=values[2],
                    prediction_ms=values[3],
                    sweep_ms=values[4],
                )
            os.replace(temp.name, saved)
        with np.load(saved, allow_pickle=False) as row:
            clean[0].append(row["lr"])
            clean[1].append(row["hgb"])
            damaged.append(row["panel"])
            predictions.append(float(row["prediction_ms"]))
            sweeps.append(float(row["sweep_ms"]))
    y = np.array([s[-1] for s in labels])
    assert y.size == 24 and y.sum() == 12
    lr, base = [np.array([s[-1] for s in model]) for model in clean]
    alt = np.stack(damaged)
    assert np.isfinite(alt).all() and np.isfinite(base).all()
    changed = (alt >= t) != (base[:, None] >= t)
    wrong = (alt >= t) != y[:, None]
    induced = wrong & ((base >= t) == y)[:, None]
    width = np.ptp(np.column_stack((base, alt)), axis=1)
    verify = changed.any(axis=1) | (width >= policies[1]["instability_delta"])
    repeated = np.broadcast_to(y[:, None], alt.shape)
    risk_coverage = []
    for cut in np.unique(width):
        keep = width <= cut
        risk_coverage.append([float(keep.mean()), float(wrong[keep].mean())])
    rng = np.random.default_rng(42)
    draws = rng.integers(0, len(y), size=(1000, len(y)))
    intervals = {
        name: np.quantile(values[draws].mean(axis=1), [0.025, 0.975]).tolist()
        for name, values in {
            "verification": verify,
            "crossing": changed.mean(axis=1),
        }.items()
    }
    roc_x, roc_y, _ = roc_curve(y, base)
    precision, recall, _ = precision_recall_curve(y, base)
    calibration = []
    for indexes in np.array_split(np.argsort(base, kind="stable"), 4):
        calibration.append(
            [float(base[indexes].mean()), float(y[indexes].mean()), len(indexes)]
        )
    return {
        "scope": "Prepared calibration sample, final recorded hour; 12 septic and 12 non-septic stays",
        "plan": "33187d20e1ad8b7b8d75a5485961cd3aae9ce7b5",
        "artifacts": MODELS,
        "partitions": counts,
        "recorded_logistic": metrics(y, lr, policies[0]["threshold"]),
        "recorded_hgb": metrics(y, base, t),
        "corrupted_hgb": metrics(repeated.ravel(), alt.ravel(), t),
        "retained_hgb": metrics(repeated[~verify].ravel(), alt[~verify].ravel(), t),
        "requests": int(verify.sum()),
        "assessments": len(y),
        "crossings": int(changed.sum()),
        "scenarios": alt.size,
        "induced_errors": int(induced.sum()),
        "induced_reviewed": int(induced[verify].sum()),
        "intervals": intervals,
        "measurements": PANEL_MEASUREMENTS,
        "faults": [row[0] for row in TEMPLATES],
        "mean_absolute_shift": np.abs(alt - base[:, None])
        .mean(axis=0)
        .reshape(6, 6)
        .tolist(),
        "risk_coverage": risk_coverage,
        "roc": list(zip(roc_x, roc_y)),
        "pr": list(zip(recall, precision)),
        "calibration": calibration,
        "patient_level": patient_level(labels, clean[1], t),
        "first_hour_positive": sum(int(s[0]) for s in labels),
        "median_ms": {
            "hgb_prediction_for_one_stay": float(np.median(predictions)),
            "fault_features_and_batched_inference": float(np.median(sweeps)),
        },
    }


if __name__ == "__main__":
    json.dump(run(), sys.stdout, indent=2, allow_nan=False)
    print()
