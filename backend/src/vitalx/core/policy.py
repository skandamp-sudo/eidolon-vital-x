"""Decision threshold and stability policy, derived from development data only.

Both numbers come from the calibration partition (the partition reserved for the calibrator
and thresholds). The test partition is never read here.

* threshold: the highest calibrated risk that still flags at least TARGET_SENSITIVITY of
  label-positive hours in the calibration partition (hour-level, as the labels are hourly).
* instability_delta: the 95th percentile of the natural hour-to-hour change in calibrated risk
  within calibration patients. A fault scenario that moves the risk further than this is
  larger than ordinary hourly variation, so the prediction deserves verification.

Operating characteristics are reported on the same rows the threshold was chosen on, so they
are optimistic; they describe the policy, they are not a performance estimate.

Usage: python -m vitalx.core.policy --model-id hgb-<hash>
"""

from __future__ import annotations

import argparse
import json
import math
import os
import sys
from pathlib import Path
from typing import Any

import numpy as np

from vitalx.core import artifacts
from vitalx.data import paths

TARGET_SENSITIVITY = 0.80
DELTA_QUANTILE = 0.95
POLICY_FILE = "policy.json"


def threshold_for_sensitivity(y: np.ndarray, p: np.ndarray, target: float) -> float:
    """Highest threshold t with mean(p[y == 1] >= t) >= target."""
    if not 0 < target <= 1:
        raise ValueError("target sensitivity must be in (0, 1]")
    pos = np.sort(p[y == 1])[::-1]
    if pos.size == 0:
        raise ValueError("no positive rows")
    return float(pos[max(math.ceil(target * pos.size) - 1, 0)])


def operating_point(y: np.ndarray, p: np.ndarray, t: float) -> dict[str, float]:
    flag = p >= t
    tp, fp = int(np.sum(flag & (y == 1))), int(np.sum(flag & (y == 0)))
    fn, tn = int(np.sum(~flag & (y == 1))), int(np.sum(~flag & (y == 0)))
    return {"sensitivity": round(tp / max(tp + fn, 1), 4),
            "specificity": round(tn / max(tn + fp, 1), 4),
            "ppv": round(tp / max(tp + fp, 1), 4),
            "flagged_fraction": round(float(flag.mean()), 4)}


def hourly_change_quantile(p: np.ndarray, groups: np.ndarray, q: float) -> float:
    """Quantile of |risk(t) - risk(t-1)| within each patient (consecutive rows only)."""
    same = groups[1:] == groups[:-1]
    d = np.abs(np.diff(p))[same]
    return float(np.quantile(d, q)) if d.size else float("nan")


def derive(model_id: str) -> dict[str, Any]:
    from vitalx.core.train import rows_for, select_patients  # local: avoid an import cycle
    from vitalx.data.ingest import Cohort
    from vitalx.data.split import read_manifest

    model, meta = artifacts.load_model(model_id)
    if model.calibrator is None:
        raise ValueError("policy requires a calibrated model")
    cohort = Cohort.load(paths.cohort_path())
    manifest = read_manifest(paths.split_manifest_path())
    X, y, groups = rows_for(cohort, select_patients(cohort, manifest, "calibration"))
    p = model.predict_features(X)
    t = threshold_for_sensitivity(y, p, TARGET_SENSITIVITY)
    return {
        "model_id": model_id,
        "artifact_sha256": meta["artifact_sha256"],
        "derived_on": "calibration partition (hour level); test partition not used",
        "target_sensitivity": TARGET_SENSITIVITY,
        # exact value: isotonic outputs have ties, and rounding up would drop tied positives
        "threshold": t,
        "operating_point_in_sample": operating_point(y, p, t),
        "instability_delta": round(hourly_change_quantile(p, groups, DELTA_QUANTILE), 6),
        "instability_delta_rule": f"q{int(DELTA_QUANTILE * 100)} of within-patient "
                                  "hour-to-hour |change| in calibrated risk",
        "note": "In-sample on the calibration partition: describes the policy, not performance.",
    }


def load_policy(model_id: str) -> dict[str, float] | None:
    """Validated threshold and delta for a saved model, or None if no policy exists."""
    f = artifacts.models_dir() / model_id / POLICY_FILE
    if not artifacts.MODEL_ID.fullmatch(model_id) or not f.is_file():
        return None
    d = json.loads(f.read_text())
    t, delta = float(d["threshold"]), float(d["instability_delta"])
    if not (0 < t < 1 and 0 < delta < 1):
        raise ValueError("policy values out of range")
    return {"threshold": t, "instability_delta": delta}


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Derive threshold and stability policy.")
    ap.add_argument("--model-id", required=True)
    a = ap.parse_args(argv)
    policy = derive(a.model_id)
    text = json.dumps(policy, indent=2) + "\n"
    (artifacts.models_dir() / a.model_id / POLICY_FILE).write_text(text)
    results = Path(os.environ.get("VITALX_RESULTS_DIR")
                   or paths.REPO_ROOT / "experiments" / "results")
    results.mkdir(parents=True, exist_ok=True)
    (results / f"{a.model_id}.policy.json").write_text(text)
    print(text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
