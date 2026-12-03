"""Engineering tests on synthetic fixtures only. No result here is a performance claim."""

import json

import numpy as np
import pytest

from vitalx.core import artifacts
from vitalx.core.config import ExperimentConfig
from vitalx.core.features import FEATURE_NAMES, build_features, patient_features
from vitalx.core.metrics import expected_calibration_error
from vitalx.core.models import TrainedModel
from vitalx.core.train import calibrate, evaluate_holdout, fit_and_select, rows_for, select_patients
from vitalx.data.causality import assert_causal
from vitalx.data.ingest import COL, build_cohort, iter_records
from vitalx.data.pipeline import patient_sepsis
from vitalx.data.split import make_splits


@pytest.fixture
def cohort_and_manifest(synthetic_raw):
    cohort, _, _ = build_cohort(iter_records(synthetic_raw))
    manifest = make_splits(cohort.patient_ids, cohort.hospitals, patient_sepsis(cohort))
    return cohort, manifest


def test_features_are_causal(cohort_and_manifest):
    cohort, _ = cohort_and_manifest
    assert_causal(patient_features, cohort.patient_rows(0))
    assert patient_features(cohort.patient_rows(0)).shape[1] == len(FEATURE_NAMES)


def test_features_do_not_cross_patients(cohort_and_manifest):
    cohort, _ = cohort_and_manifest
    two = np.concatenate([cohort.patient_rows(0), cohort.patient_rows(1)])
    n0 = cohort.lengths[0]
    two[n0:, COL["HR"]] = np.nan  # second patient never has HR
    f = build_features(two, np.array([0, n0, two.shape[0]]))
    assert np.isnan(f[n0:, FEATURE_NAMES.index("HR_last")]).all()


def test_forward_fill_never_uses_later_values():
    h = np.full((4, 41), np.nan)
    h[:, COL["ICULOS"]] = [1, 2, 3, 4]
    h[2, COL["HR"]] = 90.0
    f = patient_features(h)
    hr = f[:, FEATURE_NAMES.index("HR_last")]
    assert np.isnan(hr[:2]).all() and hr[2] == 90 and hr[3] == 90  # no back-fill
    assert f[3, FEATURE_NAMES.index("HR_hours_since")] == 1


def test_config_is_validated_and_hash_stable():
    a, b = ExperimentConfig(model="hgb"), ExperimentConfig(model="hgb")
    assert a.config_hash() == b.config_hash()
    assert ExperimentConfig(model="logistic").config_hash() != a.config_hash()
    with pytest.raises(ValueError):
        ExperimentConfig(model="hgb", params={"not_a_param": 1})
    with pytest.raises(ValueError):
        ExperimentConfig(model="hgb", train_patient_fraction=0)


def test_subset_selection_is_deterministic_and_train_only(cohort_and_manifest):
    cohort, manifest = cohort_and_manifest
    a = select_patients(cohort, manifest, "train", 0.5, 42)
    assert np.array_equal(a, select_patients(cohort, manifest, "train", 0.5, 42))
    assert all(manifest[str(cohort.patient_ids[i])] == "train" for i in a)


@pytest.mark.parametrize("kind", ["logistic", "hgb"])
def test_train_calibrate_save_load(cohort_and_manifest, tmp_path, monkeypatch, kind):
    monkeypatch.setenv("VITALX_MODELS_DIR", str(tmp_path / "models"))
    cohort, manifest = cohort_and_manifest
    cfg = ExperimentConfig(model=kind, cv_folds=2, params={"max_iter": 20})
    X, y, g = rows_for(cohort, select_patients(cohort, manifest, "train"))
    model, folds = fit_and_select(cfg, X, y, g)
    assert len(folds) == 2
    Xc, yc, _ = rows_for(cohort, select_patients(cohort, manifest, "calibration"))
    calibrate(model, Xc, yc)
    risk = model.predict_hourly(cohort.patient_rows(0))
    assert risk.shape == (cohort.lengths[0],) and ((risk >= 0) & (risk <= 1)).all()

    model_id = artifacts.save_model(model)
    loaded, meta = artifacts.load_model(model_id)
    assert isinstance(loaded, TrainedModel) and meta["calibrated"]
    assert np.allclose(loaded.predict_hourly(cohort.patient_rows(0)), risk)


def test_artifact_loading_is_guarded(tmp_path, monkeypatch, cohort_and_manifest):
    monkeypatch.setenv("VITALX_MODELS_DIR", str(tmp_path / "models"))
    for bad in ("../etc", "/tmp/x", "A", "x" * 80, "model/../../x"):
        with pytest.raises(ValueError):
            artifacts.load_model(bad)
    cohort, manifest = cohort_and_manifest
    cfg = ExperimentConfig(model="hgb", cv_folds=2, params={"max_iter": 5})
    X, y, g = rows_for(cohort, select_patients(cohort, manifest, "train"))
    model_id = artifacts.save_model(fit_and_select(cfg, X, y, g)[0])
    (tmp_path / "models" / model_id / "model.joblib").write_bytes(b"tampered")
    with pytest.raises(ValueError, match="checksum"):
        artifacts.load_model(model_id)


def test_holdout_requires_opt_in(cohort_and_manifest):
    cohort, manifest = cohort_and_manifest
    with pytest.raises(PermissionError):
        evaluate_holdout("hgb-0000", cohort, manifest)


def test_ece_perfect_calibration_is_zero():
    y = np.array([0, 1] * 50)
    assert expected_calibration_error(y, np.full(100, 0.5)) == pytest.approx(0.0)
    assert json.dumps(ExperimentConfig(model="logistic").to_json())
