import numpy as np
import pytest

from vitalx.data.features import PREDICTORS, label_vector, observed_history, predictor_matrix
from vitalx.data.ingest import COL
from vitalx.data.schema import LABEL, NON_PREDICTORS, predictor_columns
from vitalx.data.split import make_splits, read_manifest, verify_disjoint, write_manifest


def cohort_ids(n=1000, seed=0):
    rng = np.random.default_rng(seed)
    ids = np.array([f"{'A' if i % 2 else 'B'}-p{i:06d}" for i in range(n)])
    hosp = np.array([p[0] for p in ids])
    sepsis = rng.random(n) < 0.08
    return ids, hosp, sepsis


def test_split_is_deterministic_and_order_independent():
    ids, hosp, sepsis = cohort_ids()
    a = make_splits(ids, hosp, sepsis)
    perm = np.random.default_rng(1).permutation(len(ids))
    b = make_splits(ids[perm], hosp[perm], sepsis[perm])
    assert a == b


def test_split_fractions_disjoint_and_stratified():
    ids, hosp, sepsis = cohort_ids()
    a = make_splits(ids, hosp, sepsis)
    counts = verify_disjoint(a, ids)
    assert counts == {"train": 700, "calibration": 150, "test": 150}
    rate = {s: np.mean([sepsis[i] for i, p in enumerate(ids) if a[p] == s]) for s in counts}
    assert max(rate.values()) - min(rate.values()) < 0.02


def test_overlap_detected():
    ids, hosp, sepsis = cohort_ids(20)
    a = make_splits(ids, hosp, sepsis)
    with pytest.raises(AssertionError):
        verify_disjoint(a, ids[:-1])  # cohort and assignment disagree


def test_manifest_round_trip_is_byte_stable(tmp_path):
    ids, hosp, sepsis = cohort_ids(200)
    a = make_splits(ids, hosp, sepsis)
    h = dict(zip(ids.tolist(), hosp.tolist()))
    s = dict(zip(ids.tolist(), sepsis.tolist()))
    sha1 = write_manifest(tmp_path / "m1.csv", a, h, s)
    sha2 = write_manifest(tmp_path / "m2.csv", make_splits(ids, hosp, sepsis), h, s)
    assert sha1 == sha2
    assert read_manifest(tmp_path / "m1.csv") == a


def test_label_and_identifiers_excluded_from_predictors():
    assert LABEL not in PREDICTORS
    assert not NON_PREDICTORS & set(PREDICTORS)
    assert predictor_columns(["HR", LABEL, "patient_id", "hospital"]) == ["HR"]
    rows = np.arange(5 * 41, dtype=float).reshape(5, 41)
    X = predictor_matrix(rows)
    assert X.shape == (5, 40)
    assert not np.isin(label_vector(rows), X).any()


def test_observed_history_drops_future_rows():
    rows = np.zeros((6, 41))
    rows[:, COL["ICULOS"]] = np.arange(1, 7)
    hist = observed_history(rows, 3)
    assert hist[:, COL["ICULOS"]].tolist() == [1, 2, 3]
