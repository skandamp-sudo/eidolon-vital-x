"""Deterministic patient-level partitions: train 70% / calibration 15% / test 15%, seed 42.

Stratified by hospital x patient-level sepsis status. Splitting is done on patients, never on
hourly rows, so no patient contributes hours to more than one partition.
"""

from __future__ import annotations

import csv
import hashlib
from pathlib import Path

import numpy as np
from sklearn.model_selection import train_test_split

SEED = 42
SPLITS = ("train", "calibration", "test")
FRACTIONS = (0.70, 0.15, 0.15)


def _feasible(*candidates: np.ndarray) -> np.ndarray | None:
    """First stratification whose every class has >= 2 members, else None (unstratified)."""
    for s in candidates:
        if np.unique(s, return_counts=True)[1].min() >= 2:
            return s
    return None


def make_splits(patient_ids: np.ndarray, hospitals: np.ndarray, sepsis: np.ndarray,
                seed: int = SEED) -> dict[str, str]:
    """Map patient_id -> split. Input order does not affect the result.

    Stratifies by hospital x sepsis; falls back to hospital only, then none, if a class is
    too small to split (only relevant for tiny cohorts such as test fixtures)."""
    order = np.argsort(patient_ids, kind="stable")
    ids, hosp = patient_ids[order], hospitals[order]
    strata = np.char.add(hosp, sepsis[order].astype(int).astype(str))
    holdout = FRACTIONS[1] + FRACTIONS[2]
    train, rest, _, rest_strata, _, rest_hosp = train_test_split(
        ids, strata, hosp, test_size=holdout, stratify=_feasible(strata, hosp),
        random_state=seed)
    calib, test = train_test_split(rest, test_size=FRACTIONS[2] / holdout,
                                   stratify=_feasible(rest_strata, rest_hosp), random_state=seed)
    out = {str(p): "train" for p in train}
    out.update({str(p): "calibration" for p in calib})
    out.update({str(p): "test" for p in test})
    return out


def verify_disjoint(assignment: dict[str, str], all_ids: np.ndarray) -> dict[str, int]:
    """Raise if any patient is missing, duplicated, or in more than one split."""
    groups = {s: {p for p, v in assignment.items() if v == s} for s in SPLITS}
    for a in SPLITS:
        for b in SPLITS:
            if a < b and groups[a] & groups[b]:
                raise AssertionError(f"patient overlap between {a} and {b}")
    if set(assignment) != {str(p) for p in all_ids}:
        raise AssertionError("split does not cover exactly the cohort")
    return {s: len(groups[s]) for s in SPLITS}


def write_manifest(path: Path, assignment: dict[str, str], hospitals: dict[str, str],
                   sepsis: dict[str, bool]) -> str:
    """Write the manifest sorted by patient_id; return its SHA-256."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", newline="") as fh:
        w = csv.writer(fh, lineterminator="\n")
        w.writerow(["patient_id", "hospital", "sepsis", "split"])
        for pid in sorted(assignment):
            w.writerow([pid, hospitals[pid], int(sepsis[pid]), assignment[pid]])
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_manifest(path: Path) -> dict[str, str]:
    with open(path, newline="") as fh:
        return {row["patient_id"]: row["split"] for row in csv.DictReader(fh)}
