"""Prediction and stability routes on a synthetic cohort with a tiny model. No performance claims."""

import json

import pytest
from fastapi.testclient import TestClient

from vitalx.api import predict
from vitalx.api.app import app
from vitalx.core import artifacts
from vitalx.core.config import ExperimentConfig
from vitalx.core.train import fit_and_select, rows_for, select_patients
from vitalx.data import pipeline
from vitalx.data.ingest import Cohort
from vitalx.data.split import read_manifest


@pytest.fixture(scope="module")
def env(tmp_path_factory, synthetic_raw_module):
    root = tmp_path_factory.mktemp("vx")
    pipeline.run(synthetic_raw_module, root / "processed")
    cohort = Cohort.load(root / "processed" / "cohort.npz")
    manifest = read_manifest(root / "processed" / "split_manifest.csv")
    cfg = ExperimentConfig(model="logistic", cv_folds=2, params={"max_iter": 50})
    X, y, g = rows_for(cohort, select_patients(cohort, manifest, "train"))
    mp = pytest.MonkeyPatch()
    mp.setenv("VITALX_DATA_DIR", str(root))
    mp.setenv("VITALX_MODELS_DIR", str(root / "models"))
    model_id = artifacts.save_model(fit_and_select(cfg, X, y, g)[0])
    by_split = {s: next(p for p, v in manifest.items() if v == s)
                for s in ("train", "calibration", "test")}
    yield {"model_id": model_id, "patients": by_split, "mp": mp}
    mp.undo()


@pytest.fixture
def client(env, monkeypatch):
    predict._cohort_index.cache_clear()
    predict._model.cache_clear()
    monkeypatch.setenv("VITALX_ACTIVE_MODEL", env["model_id"])
    return TestClient(app, raise_server_exceptions=False)


def body(env, split="calibration", **kw):
    return {"model_id": env["model_id"], "patient_ref": env["patients"][split], "hour": 5, **kw}


def test_no_active_model_is_503(env, client, monkeypatch):
    monkeypatch.delenv("VITALX_ACTIVE_MODEL")
    assert client.post("/api/core/predict", json=body(env)).status_code == 503


def test_predict_calibration_patient(env, client):
    r = client.post("/api/core/predict", json=body(env))
    assert r.status_code == 200
    d = r.json()
    assert 0 <= d["risk"] <= 1 and d["calibrated"] is False and "Not a clinically" in d["disclaimer"]


def test_training_patients_are_not_served(env, client):
    assert client.post("/api/core/predict", json=body(env, "train")).status_code == 404


def test_unknown_model_and_patient(env, client):
    assert client.post("/api/core/predict",
                       json={**body(env), "model_id": "hgb-deadbeef"}).status_code == 404
    assert client.post("/api/core/predict",
                       json={**body(env), "patient_ref": "B-p999999"}).status_code == 404


@pytest.mark.parametrize("bad", [{"hour": 0}, {"hour": "x"}, {"extra": 1},
                                 {"patient_ref": "../../etc/passwd"}])
def test_invalid_requests_are_422(env, client, bad):
    assert client.post("/api/core/predict", json=body(env, **bad)).status_code == 422


def test_stability_report(env, client):
    sc = [{"measurement": "HR", "kind": "scale", "params": {"start_hour": 1, "factor": 1.5}},
          {"measurement": "Resp", "kind": "dropout",
           "params": {"start_hour": 1, "duration_hours": 4}}]
    r = client.post("/api/lab/stability", json=body(env, "test", scenarios=sc))
    assert r.status_code == 200
    d = r.json()
    assert d["verdict"] in {"stable_under_tested_scenarios", "verification_recommended"}
    assert "not a confidence interval" in d["range_note"]
    assert len(d["scenario_risks"]) == 2


def test_stability_rejects_out_of_bounds_fault(env, client):
    sc = [{"measurement": "HR", "kind": "scale", "params": {"start_hour": 1, "factor": 50}}]
    r = client.post("/api/lab/stability", json=body(env, scenarios=sc))
    assert r.status_code == 422 and "Traceback" not in r.text


def test_responses_carry_no_raw_measurements(env, client):
    d = client.post("/api/core/predict", json=body(env)).json()
    assert set(d) == {"model_id", "patient_ref", "hour", "risk", "calibrated", "disclaimer"}
    assert "values" not in json.dumps(d)
