"""Frozen evaluation runner on a synthetic cohort. No performance claims."""

import json
import sys
import types

import numpy as np
import pytest

from vitalx.core import artifacts, policy
from vitalx.core.config import ExperimentConfig
from vitalx.core.train import calibrate, fit_and_select, rows_for, select_patients
from vitalx.data import pipeline
from vitalx.data.ingest import Cohort
from vitalx.data.split import read_manifest
from vitalx.evidence import evaluate as ev


@pytest.fixture(scope="module")
def setup(tmp_path_factory, synthetic_raw_module):
    root = tmp_path_factory.mktemp("ev")
    pipeline.run(synthetic_raw_module, root / "processed")
    mp = pytest.MonkeyPatch()
    for var, sub in [("VITALX_DATA_DIR", ""), ("VITALX_MODELS_DIR", "models"),
                     ("VITALX_RESULTS_DIR", "results")]:
        mp.setenv(var, str(root / sub))
    cohort = Cohort.load(root / "processed" / "cohort.npz")
    manifest = read_manifest(root / "processed" / "split_manifest.csv")
    cfg = ExperimentConfig(model="logistic", cv_folds=2, params={"max_iter": 200},
                           calibration="sigmoid")
    model = fit_and_select(cfg, *rows_for(cohort, select_patients(cohort, manifest, "train")))[0]
    Xc, yc, _ = rows_for(cohort, select_patients(cohort, manifest, "calibration"))
    calibrate(model, Xc, yc)
    model_id = artifacts.save_model(model)
    (artifacts.models_dir() / model_id / policy.POLICY_FILE).write_text(
        json.dumps({"threshold": 0.3, "instability_delta": 0.05}))
    yield {"model_id": model_id, "root": root}
    mp.undo()


def test_patient_level_hand_computed():
    # septic: first positive at row 2 -> onset row 8; first alert at row 3 -> lead 5 h
    ys = [np.array([0, 0, 1, 1, 1, 1, 1, 1, 1, 1]), np.zeros(24)]
    ps = [np.array([0, 0, 0, .9, 0, 0, 0, 0, 0, 0]), np.r_[np.full(6, .9), np.zeros(18)]]
    d = ev.patient_level(ys, ps, 0.5)
    assert d["septic_flagged_before_onset"] == 1.0 and d["median_lead_hours_first_alert"] == 5
    assert d["non_septic_with_any_alert"] == 1.0 and d["non_septic_flagged_hours_per_24h"] == 6.0


def test_split_by_patient_keeps_contiguous_groups():
    parts = ev.split_by_patient(np.arange(6), np.array([3, 3, 7, 7, 7, 1]))
    assert [p.tolist() for p in parts] == [[0, 1], [2, 3, 4], [5]]


def test_test_split_is_gated(setup):
    with pytest.raises(PermissionError):
        ev.evaluate(setup["model_id"], "test")
    # without the utility module the protocol is incomplete, so test is refused
    if ev._utility_module() is None:
        with pytest.raises(RuntimeError, match="utility"):
            ev.evaluate(setup["model_id"], "test", i_understand_this_uses_the_test_set=True)
    with pytest.raises(ValueError):
        ev.evaluate(setup["model_id"], "train")


def test_dry_run_on_calibration(setup):
    r = ev.evaluate(setup["model_id"], "calibration")
    assert r["split"] == "calibration" and r["scope"].startswith("DRY RUN")
    assert set(r["subsets"]) == {"all", "hospital_A", "hospital_B",
                                 "excluding_positive_from_hour_1"}
    allp = r["subsets"]["all"]
    assert allp["patients"] == r["patients"] > 0
    assert "at_threshold" in allp["hour_level"] and "septic_patients" in allp["patient_level"]


def test_intervals_and_run_once_lock(setup, monkeypatch):
    fake = types.ModuleType("vitalx.evidence.utility")

    def boot(metric, groups, n_boot=1000, seed=42, alpha=0.05):
        rng = np.random.default_rng(seed)
        vals = [metric([groups[i] for i in rng.integers(0, len(groups), len(groups))])
                for _ in range(n_boot)]
        return metric(groups), float(np.nanpercentile(vals, 2.5)), float(np.nanpercentile(vals, 97.5))

    for name, fn in [("patient_utility", lambda y, p: 0.0),
                     ("normalized_utility", lambda ys, ps: 0.5), ("bootstrap_ci", boot)]:
        setattr(fake, name, fn)
    monkeypatch.setitem(sys.modules, "vitalx.evidence.utility", fake)
    monkeypatch.setattr(ev, "BOOT_N", 5)
    r = ev.evaluate(setup["model_id"], "calibration")
    b = r["subsets"]["all"]["bootstrap"]
    assert set(b) == {"auroc", "auprc", "brier", "ece", "utility"} and b["utility"]["point"] == 0.5
    # the result file of a test run locks further test runs
    lock = setup["root"] / "results" / f"{setup['model_id']}.test.json"
    lock.parent.mkdir(parents=True, exist_ok=True)
    lock.write_text("{}")
    try:
        with pytest.raises(PermissionError, match="runs once"):
            ev.evaluate(setup["model_id"], "test", i_understand_this_uses_the_test_set=True)
    finally:
        lock.unlink()
