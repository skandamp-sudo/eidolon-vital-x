"""Build the cohort, aggregate statistics and split manifest from data/raw/.

Usage:  python -m vitalx.data.pipeline

Outputs (all under data/processed/, gitignored):
  cohort.npz              validated hourly records of usable patients
  ingestion_issues.csv    every error and warning found, one row each
  split_manifest.csv      patient_id -> train / calibration / test
  dataset_summary.json    aggregate statistics only (served by the API)
"""

from __future__ import annotations

import csv
import hashlib
import json
import resource
import sys
import time
from collections import Counter
from dataclasses import asdict
from datetime import UTC, datetime
from pathlib import Path

import numpy as np

from vitalx.data import paths
from vitalx.data.ingest import COL, Cohort, Issue, build_cohort, iter_records
from vitalx.data.schema import FEATURES, LABEL, TIME_COLUMN
from vitalx.data.split import SEED, make_splits, verify_disjoint, write_manifest

PUBLISHED = {"A": 20336, "B": 20000, "total": 40336}
QUANTILES = (1, 5, 25, 50, 75, 95, 99)
LOS_BINS = (0, 12, 24, 48, 72, 96, 168, 336, 10**6)


def _q(x: np.ndarray) -> dict[str, float | int | None]:
    x = x[~np.isnan(x)]
    out: dict[str, float | int | None]
    if x.size == 0:
        out = {f"p{q}": None for q in QUANTILES}
        return out | {"mean": None, "std": None, "n": 0}
    qs = np.percentile(x, QUANTILES)
    out = {}
    return out | ({f"p{q}": round(float(v), 4) for q, v in zip(QUANTILES, qs, strict=True)}
            | {"mean": round(float(x.mean()), 4), "std": round(float(x.std()), 4), "n": int(x.size)})


def patient_sepsis(c: Cohort) -> np.ndarray:
    y = c.values[:, COL[LABEL]]
    return np.maximum.reduceat(y, c.offsets[:-1]) == 1 if len(c.patient_ids) else np.array([], bool)


def group_stats(c: Cohort, mask_p: np.ndarray) -> dict:
    """Statistics for the patients selected by mask_p."""
    mask_r = np.repeat(mask_p, c.lengths)
    v = c.values[mask_r]
    y = v[:, COL[LABEL]]
    los = c.lengths[mask_p].astype(float)
    sepsis = patient_sepsis(c)[mask_p]
    first_pos = []
    for i in np.flatnonzero(mask_p & patient_sepsis(c)):
        rows = c.patient_rows(int(i))
        first_pos.append(rows[int(np.argmax(rows[:, COL[LABEL]] == 1)), COL[TIME_COLUMN]])
    first_pos_arr = np.array(first_pos, dtype=float)
    hist, _ = np.histogram(los, bins=LOS_BINS)
    return {
        "patients": int(mask_p.sum()),
        "hourly_rows": int(v.shape[0]),
        "sepsis_patients": int(sepsis.sum()),
        "sepsis_patient_fraction": round(float(sepsis.mean()), 6) if sepsis.size else None,
        "positive_label_rows": int((y == 1).sum()),
        "positive_hourly_prevalence": round(float((y == 1).mean()), 6) if y.size else None,
        "length_of_stay_hours": _q(los) | {
            "histogram": {f"{a}-{b}" if b < 10**6 else f">={a}": int(n)
                          for a, b, n in zip(LOS_BINS[:-1], LOS_BINS[1:], hist, strict=True)}},
        "first_positive_label_iculos": _q(first_pos_arr) | {
            "positive_from_first_row": int(np.sum(first_pos_arr <= 1)) if first_pos_arr.size else 0},
        "missingness": {f: round(float(np.isnan(v[:, COL[f]]).mean()), 6) if v.size else None
                        for f in FEATURES},
        "feature_distributions": {f: _q(v[:, COL[f]]) for f in FEATURES},
    }


def write_issues(path: Path, issues: list[Issue]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=["patient_id", "severity", "kind", "detail", "row"],
                           lineterminator="\n")
        w.writeheader()
        for i in issues:
            w.writerow(asdict(i))


def run(raw: Path | None = None, out: Path | None = None) -> dict:
    raw = raw or paths.raw_dir()
    out = out or paths.processed_dir()
    t0 = time.perf_counter()
    cohort, issues, seen = build_cohort(iter_records(raw))
    if not len(cohort.patient_ids):
        raise RuntimeError(f"no usable .psv records under {raw}")

    sepsis = patient_sepsis(cohort)
    assignment = make_splits(cohort.patient_ids, cohort.hospitals, sepsis, SEED)
    split_counts = verify_disjoint(assignment, cohort.patient_ids)
    pid_list = [str(p) for p in cohort.patient_ids]
    manifest_sha = write_manifest(out / "split_manifest.csv", assignment,
                                  dict(zip(pid_list, map(str, cohort.hospitals), strict=True)),
                                  dict(zip(pid_list, map(bool, sepsis), strict=True)))
    split_arr = np.array([assignment[p] for p in pid_list])
    split_detail = {s: {"patients": int((split_arr == s).sum()),
                        "sepsis_patients": int(sepsis[split_arr == s].sum()),
                        "by_hospital": {h: int(((split_arr == s) & (cohort.hospitals == h)).sum())
                                        for h in ("A", "B")}}
                    for s in split_counts}

    write_issues(out / "ingestion_issues.csv", issues)
    cohort.save(out / "cohort.npz")

    errors = [i for i in issues if i.severity == "error"]
    provenance_file = raw / "PROVENANCE.json"
    provenance = json.loads(provenance_file.read_text()) if provenance_file.exists() else None
    all_p = np.ones(len(cohort.patient_ids), bool)
    summary = {
        "generated_at_utc": datetime.now(UTC).isoformat(timespec="seconds"),
        "dataset_version": "PhysioNet/CinC Challenge 2019 v1.0.0",
        "provenance": {k: provenance[k] for k in ("acquired_at_utc", "files_verified",
                                                  "files_failed", "manifest_sha256",
                                                  "license_page_states", "license_file_states")}
                      if provenance else None,
        "files_found": {"A": seen.get("A", 0), "B": seen.get("B", 0),
                        "total": sum(seen.values())},
        "published_expected_patients": PUBLISHED,
        "ingestion": {
            "usable_patients": len(cohort.patient_ids),
            "excluded_patients": len({i.patient_id for i in errors}),
            "issue_counts": {f"{k[0]}:{k[1]}": n for k, n in
                             sorted(Counter((i.severity, i.kind) for i in issues).items())},
            "patients_with_warnings": len({i.patient_id for i in issues
                                           if i.severity == "warning"}),
        },
        "overall": group_stats(cohort, all_p),
        "by_hospital": {h: group_stats(cohort, cohort.hospitals == h) for h in ("A", "B")},
        "splits": {
            "seed": SEED, "unit": "patient",
            "stratified_by": ["hospital", "patient_sepsis"],
            "manifest_sha256": manifest_sha,
            "patient_overlap": 0,
            "detail": split_detail,
        },
        "label_semantics": "SepsisLabel=1 for t >= t_sepsis - 6 h (sepsis patients); used unshifted",
        "build_seconds": round(time.perf_counter() - t0, 1),
        "peak_rss_mb": round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
                             / (1024 * 1024 if sys.platform == "darwin" else 1024), 1),
    }
    text = json.dumps(summary, indent=2) + "\n"
    (out / "dataset_summary.json").write_text(text)
    summary["summary_sha256"] = hashlib.sha256(text.encode()).hexdigest()
    return summary


def main() -> int:
    s = run()
    o = s["overall"]
    print(json.dumps({
        "files_found": s["files_found"], "ingestion": s["ingestion"],
        "patients": o["patients"], "hourly_rows": o["hourly_rows"],
        "sepsis_patients": o["sepsis_patients"],
        "positive_hourly_prevalence": o["positive_hourly_prevalence"],
        "splits": {k: v["patients"] for k, v in s["splits"]["detail"].items()},
        "manifest_sha256": s["splits"]["manifest_sha256"],
        "build_seconds": s["build_seconds"], "peak_rss_mb": s["peak_rss_mb"],
    }, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
