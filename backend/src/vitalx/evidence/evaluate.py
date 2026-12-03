"""Development dry run. The joint held-out run is reserved by scripts/equilibrium_holdout.py."""
from __future__ import annotations

import argparse
import importlib
import json
import os
import sys
from datetime import UTC, datetime
from pathlib import Path
from types import ModuleType
from typing import Any

import numpy as np

from vitalx.core import artifacts
from vitalx.core.policy import load_policy
from vitalx.data import paths

ONSET_OFFSET_H = 6  # SepsisLabel = 1 from t_sepsis - 6 h, so t_sepsis = first positive + 6
BOOT_SEED = 42
BOOT_N = 1000


def _results_dir() -> Path:
    return Path(os.environ.get("VITALX_RESULTS_DIR")
                or paths.REPO_ROOT / "experiments" / "results")


def _utility_module() -> ModuleType | None:
    try:
        mod = importlib.import_module("vitalx.evidence.utility")
    except ModuleNotFoundError:
        return None
    needed = ("patient_utility", "normalized_utility", "bootstrap_ci")
    return mod if all(callable(getattr(mod, n, None)) for n in needed) else None


def split_by_patient(values: np.ndarray, groups: np.ndarray) -> list[np.ndarray]:
    """Rows are contiguous per patient (rows_for keeps cohort order)."""
    cuts = np.flatnonzero(np.diff(groups)) + 1
    return np.split(values, cuts)


def patient_level(ys: list[np.ndarray], ps: list[np.ndarray], t: float) -> dict[str, Any]:
    """Alert behaviour per patient at threshold t.

    Septic: flagged at least once before t_sepsis (= first positive label hour + 6), and the
    median lead time of the first such alert. Non-septic: share with any alert, and flagged
    hours per 24 patient-hours."""
    flagged_before, leads = 0, []
    septic = 0
    neg_alerted, neg_flag_hours, neg_hours, negatives = 0, 0, 0, 0
    for y, p in zip(ys, ps, strict=True):
        alerts = p >= t
        pos = np.flatnonzero(y == 1)
        if pos.size:
            septic += 1
            onset = int(pos[0]) + ONSET_OFFSET_H
            before = np.flatnonzero(alerts[:min(onset, y.size)])
            if before.size:
                flagged_before += 1
                leads.append(onset - int(before[0]))
        else:
            negatives += 1
            neg_alerted += int(alerts.any())
            neg_flag_hours += int(alerts.sum())
            neg_hours += int(y.size)
    return {
        "septic_patients": septic,
        "septic_flagged_before_onset": round(flagged_before / septic, 4) if septic else None,
        "median_lead_hours_first_alert": float(np.median(leads)) if leads else None,
        "non_septic_patients": negatives,
        "non_septic_with_any_alert": round(neg_alerted / negatives, 4) if negatives else None,
        "non_septic_flagged_hours_per_24h": round(24 * neg_flag_hours / neg_hours, 3) if neg_hours else None,
    }


def evaluate(model_id: str, split: str, *, i_understand_this_uses_the_test_set: bool = False,
             with_intervals: bool = True) -> dict[str, Any]:
    from vitalx.core.train import rows_for, select_patients
    from vitalx.data.ingest import Cohort
    from vitalx.data.split import read_manifest

    if split not in ("calibration", "test"):
        raise ValueError("split must be 'calibration' or 'test'")
    util = _utility_module()
    lock = _results_dir() / f"{model_id}.test.json"
    if split == "test":
        if not i_understand_this_uses_the_test_set:
            raise PermissionError("held-out evaluation requires explicit opt-in")
        if lock.exists():
            raise PermissionError(f"test evaluation already ran for {model_id}; it runs once")
        if util is None or not with_intervals:
            raise RuntimeError("the frozen protocol needs vitalx.evidence.utility (utility "
                               "score and bootstrap intervals) before the test split is opened")

        raise PermissionError("use the joint reserved Equilibrium runner for the frozen test")

    model, meta = artifacts.load_model(model_id)
    policy = load_policy(model_id)
    if policy is None:
        raise RuntimeError("no policy for this model: run vitalx.core.policy first")
    t = policy["threshold"]
    manifest = read_manifest(paths.split_manifest_path())
    if paths.data_dir().resolve() == (paths.REPO_ROOT / "data").resolve():
        # The default archive contains observations from every split.
        from vitalx.data.ingest import build_cohort, parse_psv_file
        from vitalx.data.schema import HOSPITAL_SETS
        cohort, _, _ = build_cohort(parse_psv_file(
            paths.raw_dir() / HOSPITAL_SETS[pid[0]] / (pid[2:] + ".psv"), pid[0])
            for pid in sorted(manifest) if manifest[pid] == "calibration")
    else:
        cohort = Cohort.load(paths.cohort_path())
    patients = select_patients(cohort, manifest, split)
    X, y, groups = rows_for(cohort, patients)
    p = model.predict_features(X)
    del X
    ys, ps = split_by_patient(y, groups), split_by_patient(p, groups)
    refs = [str(cohort.patient_ids[i]) for i in patients]
    early = np.array([bool(v.size and v[0] == 1) for v in ys])
    hosp = np.array([r[0] for r in refs])

    subsets = {"all": np.ones(len(ys), bool), "hospital_A": hosp == "A",
               "hospital_B": hosp == "B", "excluding_positive_from_hour_1": ~early}
    report: dict[str, Any] = {
        "model_id": model_id, "artifact_sha256": meta["artifact_sha256"],
        "split": split,
        "scope": ("HELD-OUT TEST, run once on a frozen model." if split == "test" else
                  "DRY RUN on the calibration partition: checks the runner. Not a performance "
                  "estimate; the threshold and calibrator were fitted on these patients."),
        "run_at_utc": datetime.now(UTC).isoformat(timespec="seconds"),
        "threshold": t, "patients": len(ys), "positive_from_hour_1": int(early.sum()),
        "subsets": {},
    }
    for name, m in subsets.items():
        sy = [v for v, k in zip(ys, m, strict=True) if k]
        sp = [v for v, k in zip(ps, m, strict=True) if k]
        entry: dict[str, Any] = {"patients": len(sy), "patient_level": patient_level(sy, sp, t)}
        from vitalx.evidence.cluster import summarize_clusters
        if sy:
            summary = summarize_clusters(sy, sp, t, n_boot=BOOT_N if with_intervals else 0)
            entry["hour_level"] = {"rows": summary["hours"], "positives": summary["positive_hours"],
                                   **{k: d["point"] for k, d in summary["metrics"].items()},
                                   "at_threshold": summary["at_threshold"]}
            entry["hour_level"]["at_threshold"]["flagged_fraction"] = summary["at_threshold"]["flagged_hour_fraction"]
            entry["bootstrap"] = summary["metrics"] if with_intervals else "skipped by request"
        else:
            entry["hour_level"] = entry["bootstrap"] = None
        report["subsets"][name] = entry
    return report


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Frozen evaluation runner.")
    ap.add_argument("--model-id", required=True)
    ap.add_argument("--split", choices=["calibration", "test"], required=True)
    ap.add_argument("--i-understand-this-uses-the-test-set", action="store_true")
    ap.add_argument("--no-intervals", action="store_true",
                    help="dry run only: skip bootstrap intervals (fast)")
    a = ap.parse_args(argv)
    report = evaluate(a.model_id, a.split,
                      i_understand_this_uses_the_test_set=a.i_understand_this_uses_the_test_set,
                      with_intervals=not a.no_intervals)
    # Preserve the original V1 development report used by the demonstration.
    out = _results_dir() / f"{a.model_id}.equilibrium-calibration-dryrun.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, indent=2, allow_nan=False) + "\n")
    print(json.dumps(report, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
