"""Training, calibration and held-out evaluation, each restricted to its own partition.

  1. fit_and_select  - train partition only: patient-grouped CV (model selection), then fit
  2. calibrate       - calibration partition only: fit the probability calibrator
  3. evaluate_holdout - test partition only, once, on a frozen saved model; requires opt-in

Usage (smoke test, train partition only):
  python -m vitalx.core.train --model hgb --train-fraction 0.1
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
import time
from pathlib import Path

import numpy as np
from sklearn.model_selection import GroupKFold

from vitalx.core import artifacts
from vitalx.core.config import ExperimentConfig
from vitalx.core.features import build_features
from vitalx.core.metrics import summarize
from vitalx.core.models import Calibrator, TrainedModel, build_estimator
from vitalx.data import paths
from vitalx.data.features import LABEL_IDX
from vitalx.data.ingest import Cohort
from vitalx.data.split import read_manifest


def select_patients(cohort: Cohort, manifest: dict[str, str], split: str,
                    fraction: float = 1.0, seed: int = 42) -> np.ndarray:
    """Indices of cohort patients in `split`. A fraction < 1 picks a deterministic subset by a
    seeded hash of patient_id, so the same patients are chosen on every machine."""
    idx = [i for i, p in enumerate(cohort.patient_ids) if manifest.get(str(p)) == split]
    if fraction < 1:
        def keep(pid: str) -> bool:
            h = hashlib.sha256(f"{seed}:{pid}".encode()).digest()
            return int.from_bytes(h[:8], "big") / 2**64 < fraction
        idx = [i for i in idx if keep(str(cohort.patient_ids[i]))]
    return np.array(idx, dtype=np.int64)


def rows_for(cohort: Cohort, patients: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """(features, labels, patient group ids) for the given patients only."""
    lengths = cohort.lengths[patients]
    sub_offsets = np.concatenate([[0], np.cumsum(lengths)])
    take = np.concatenate([np.arange(cohort.offsets[i], cohort.offsets[i + 1]) for i in patients])
    values = cohort.values[take]
    X = build_features(values, sub_offsets)
    y = values[:, LABEL_IDX].astype(np.int8)
    groups = np.repeat(patients, lengths)
    return X, y, groups


def fit_and_select(cfg: ExperimentConfig, X: np.ndarray, y: np.ndarray,
                   groups: np.ndarray) -> tuple[TrainedModel, list[dict]]:
    """Patient-grouped CV inside the training rows, then a final fit on all of them."""
    folds = []
    for k, (tr, va) in enumerate(GroupKFold(n_splits=cfg.cv_folds).split(X, y, groups)):
        est = build_estimator(cfg).fit(X[tr], y[tr])
        folds.append({"fold": k, **summarize(y[va], est.predict_proba(X[va])[:, 1])})
    model = TrainedModel(f"{cfg.model}-{cfg.config_hash()}", cfg, build_estimator(cfg).fit(X, y))
    return model, folds


def calibrate(model: TrainedModel, X_cal: np.ndarray, y_cal: np.ndarray) -> dict:
    """Fit the calibrator on calibration-partition rows. Returns pre/post metrics on them."""
    raw = model.scores(X_cal)
    model.calibrator = Calibrator(model.config.calibration).fit(raw, y_cal)
    return {"uncalibrated": summarize(y_cal, raw),
            "calibrated_in_sample": summarize(y_cal, model.calibrator.transform(raw))}


def evaluate_holdout(model_id: str, cohort: Cohort, manifest: dict[str, str], *,
                     i_understand_this_uses_the_test_set: bool = False) -> dict:
    """Final evaluation on the test partition. Only for frozen, saved models; run once."""
    if not i_understand_this_uses_the_test_set:
        raise PermissionError("held-out evaluation requires explicit opt-in")
    model, meta = artifacts.load_model(model_id)
    X, y, _ = rows_for(cohort, select_patients(cohort, manifest, "test"))
    return {"model_id": model_id, "config_hash": meta["config_hash"],
            "test": summarize(y, model.predict_features(X))}


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Fit on train, optionally calibrate. Never uses test.")
    ap.add_argument("--model", choices=["logistic", "hgb"], default="hgb")
    ap.add_argument("--train-fraction", type=float, default=0.1)
    ap.add_argument("--calibrate", action="store_true",
                    help="fit the probability calibrator on the calibration partition")
    ap.add_argument("--save", action="store_true",
                    help="save the model artifact and an aggregate report in experiments/results")
    a = ap.parse_args(argv)
    cfg = ExperimentConfig(model=a.model, train_patient_fraction=a.train_fraction)
    t0 = time.perf_counter()
    cohort = Cohort.load(paths.cohort_path())
    manifest = read_manifest(paths.split_manifest_path())
    patients = select_patients(cohort, manifest, "train", cfg.train_patient_fraction, cfg.seed)
    X, y, groups = rows_for(cohort, patients)
    model, folds = fit_and_select(cfg, X, y, groups)
    smoke = cfg.train_patient_fraction < 1
    report: dict = {
        "scope": ("SMOKE TEST: train subset, internal patient-grouped CV. Not a performance "
                  "estimate." if smoke else
                  "DEVELOPMENT: fitted on the full train partition; CV inside train for model "
                  "selection; calibrator fitted on the calibration partition. The test "
                  "partition was not used."),
        "config": json.loads(cfg.to_json()), "config_hash": cfg.config_hash(),
        "train_patients": int(patients.size), "train_rows": int(y.size),
        "cv_folds": folds,
        "cv_mean": {k: round(float(np.mean([f[k] for f in folds])), 4)
                    for k in ("auroc", "auprc", "brier", "ece")},
    }
    del X, y, groups
    if a.calibrate:
        cal = select_patients(cohort, manifest, "calibration")
        Xc, yc, _ = rows_for(cohort, cal)
        report["calibration_patients"] = int(cal.size)
        report["calibration_split"] = calibrate(model, Xc, yc)
        report["calibration_note"] = (
            "'uncalibrated' = model on unseen calibration patients; 'calibrated_in_sample' is "
            "measured on the same rows the calibrator was fitted on, so it is optimistic.")
    report["seconds"] = round(time.perf_counter() - t0, 1)
    if a.save:
        report["model_id"] = artifacts.save_model(model, extra={"smoke_test": smoke})
        results = Path(os.environ.get("VITALX_RESULTS_DIR")
                       or paths.REPO_ROOT / "experiments" / "results")
        out = results / f"{report['model_id']}.json"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
