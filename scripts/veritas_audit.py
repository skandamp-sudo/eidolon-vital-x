"""Phase 0, offline calibration-only parity audit. Emits aggregates, never row outputs."""

import json
from time import perf_counter

import numpy as np
from equilibrium import ROOT, inputs, read_stay
from vitalx.core.artifacts import load_model
from vitalx.core.features import FEATURE_NAMES, build_features, patient_features
from vitalx.core.metrics import summarize
from vitalx.core.policy import (
    hourly_change_quantile,
    operating_point,
    threshold_for_sensitivity,
)
from vitalx.data.features import LABEL_IDX

MODEL = "hgb-fa94417d2666aacf"


def run():
    start = perf_counter()
    patients, hashes = inputs("calibration")
    policy = json.loads((ROOT / "release-models" / MODEL / "policy.json").read_text())
    model, _ = load_model(MODEL)
    stays = [read_stay(ref, patients, hashes) for ref in sorted(patients)]
    lengths = [len(stay) for stay in stays]
    offsets = np.r_[0, np.cumsum(lengths)]
    values = np.concatenate(stays)
    cohort = build_features(values, offsets)
    per_patient = np.concatenate([patient_features(stay) for stay in stays])
    equal = (cohort == per_patient) | (np.isnan(cohort) & np.isnan(per_patient))
    # Same model, same scoring batch size: isolate feature construction as the intervention.
    p = model.predict_features(cohort)
    q = model.predict_features(per_patient)
    y = values[:, LABEL_IDX]
    groups = np.repeat(np.arange(len(stays)), lengths)
    tau = policy["threshold"]
    per_hour = np.round(q, 5)
    return {
        "scope": "Phase 0 baseline parity, every calibration stay in original hospital/file order",
        "patients": len(stays),
        "hours": len(y),
        "threshold": tau,
        "calibration_metrics": summarize(y, p),
        "derived_threshold": threshold_for_sensitivity(
            y, p, policy["target_sensitivity"]
        ),
        "derived_margin": round(hourly_change_quantile(p, groups, 0.95), 6),
        "operating_point": operating_point(y, p, tau),
        "features_unequal_by_column": {
            k: int(v)
            for k, v in zip(FEATURE_NAMES, (~equal).sum(axis=0), strict=True)
            if v
        },
        "hours_with_different_features": int(np.sum(~equal.all(axis=1))),
        "hours_with_different_risks": int(np.sum(p != q)),
        "max_absolute_risk_difference": float(np.max(np.abs(p - q))),
        "different_alerts_between_feature_paths": int(np.sum((p >= tau) != (q >= tau))),
        "different_alerts_after_timeline_rounding": int(
            np.sum((per_hour >= tau) != (q >= tau))
        ),
        "elapsed_seconds": perf_counter() - start,
    }


if __name__ == "__main__":
    print(json.dumps(run(), indent=2, allow_nan=False))
