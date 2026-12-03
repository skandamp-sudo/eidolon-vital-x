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


@pytest.mark.parametrize("split", ["train", "test"])
def test_training_and_test_patients_are_not_served(env, client, split):
    assert client.post("/api/core/predict", json=body(env, split)).status_code == 404
    r = client.get("/api/monitor/timeline",
                   params={"model_id": env["model_id"], "patient_ref": env["patients"][split]})
    assert r.status_code == 404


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
    r = client.post("/api/lab/stability", json=body(env, scenarios=sc))
    assert r.status_code == 200
    d = r.json()
    assert d["verdict"] in {"stable_under_tested_scenarios", "verification_recommended"}
    assert "not a confidence interval" in d["range_note"]
    assert d["threshold"] == 0.5 and d["policy_source"].startswith("fallback")
    assert len(d["scenario_risks"]) == 2


def test_stability_rejects_out_of_bounds_fault(env, client):
    sc = [{"measurement": "HR", "kind": "scale", "params": {"start_hour": 1, "factor": 50}}]
    r = client.post("/api/lab/stability", json=body(env, scenarios=sc))
    assert r.status_code == 422 and "Traceback" not in r.text


def test_responses_carry_no_raw_measurements(env, client):
    d = client.post("/api/core/predict", json=body(env)).json()
    assert set(d) == {"model_id", "patient_ref", "hour", "risk", "calibrated", "disclaimer"}
    assert "values" not in json.dumps(d)


def test_active_model_and_patient_list(env, client):
    m = client.get("/api/core/model").json()
    assert m["model_id"] == env["model_id"] and m["policy"]["threshold"] == 0.5
    d = client.get("/api/monitor/patients").json()
    assert [p["patient_ref"] for p in d["synthetic"]] == ["SYN-001", "SYN-002"]
    assert all(p["source"] == "historical" for p in d["historical"])


@pytest.mark.parametrize("ref", ["SYN-002", "calibration"])
def test_timeline(env, client, ref):
    ref = env["patients"].get(ref, ref)
    r = client.get("/api/monitor/timeline", params={"model_id": env["model_id"], "patient_ref": ref})
    assert r.status_code == 200
    d = r.json()
    n = len(d["hours"])
    assert n == len(d["risk"]) and all(len(v) == n for v in d["vitals"].values())
    assert set(d["vitals"]) == {"HR", "O2Sat", "Temp", "SBP", "MAP", "Resp"}
    assert all(f["origin"] == "observed" for f in d["flags"])
    if ref.startswith("SYN"):
        assert d["source"] == "synthetic" and d["dataset_label"] is None
        assert any("SYNTHETIC" in n for n in d["notes"])


def test_timeline_rejects_bad_refs(env, client):
    for ref in ["SYN-999", "../etc", "B-p999999"]:
        r = client.get("/api/monitor/timeline",
                       params={"model_id": env["model_id"], "patient_ref": ref})
        assert r.status_code in (404, 422)


def test_scenario_panel_is_valid_and_bounded(client):
    d = client.get("/api/lab/scenarios", params={"hour": 3}).json()
    assert 0 < len(d["scenarios"]) <= 64
    assert all(s["rationale"] and s["params"]["start_hour"] >= 1 for s in d["scenarios"])
    assert client.get("/api/lab/scenarios", params={"hour": 0}).status_code == 422


def test_perturb_marks_simulated(env, client):
    sc = {"measurement": "HR", "kind": "scale", "params": {"start_hour": 1, "factor": 2.0}}
    r = client.post("/api/lab/perturb", json={"model_id": env["model_id"],
                                              "patient_ref": "SYN-001", "hour": 24,
                                              "scenario": sc})
    assert r.status_code == 200
    d = r.json()
    assert d["source"] == "synthetic" and "SIMULATED" in d["note"]
    assert len(d["baseline_risk"]) == len(d["perturbed_risk"]) == 24
    assert all(f["origin"] == "simulated" for f in d["simulated_flags"])
    b, p = d["baseline_values"], d["perturbed_values"]
    assert any(x is not None and y is not None and y == pytest.approx(2 * x, abs=0.01)
               for x, y in zip(b, p, strict=True))


def test_policy_threshold_is_used(env, client):
    f = artifacts.models_dir() / env["model_id"] / "policy.json"
    f.write_text(json.dumps({"threshold": 0.3, "instability_delta": 0.05}))
    try:
        predict._model.cache_clear()
        sc = [{"measurement": "HR", "kind": "dropout",
               "params": {"start_hour": 1, "duration_hours": 4}}]
        d = client.post("/api/lab/stability", json=body(env, scenarios=sc)).json()
        assert d["threshold"] == 0.3 and d["instability_delta"] == 0.05
    finally:
        f.unlink()
        predict._model.cache_clear()
