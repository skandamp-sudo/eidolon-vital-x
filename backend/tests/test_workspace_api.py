"""Read-only workspace routes: they report what is recorded and never invent a figure."""

import json

from fastapi.testclient import TestClient

from vitalx.api import workspace
from vitalx.api.app import app
from vitalx.lab.faults import PARAM_BOUNDS, SIMULATABLE

client = TestClient(app, raise_server_exceptions=False)
MID = "hgb-0123456789abcdef"


def test_evidence_summary_reads_only_recorded_results(tmp_path, monkeypatch):
    monkeypatch.setenv("VITALX_RESULTS_DIR", str(tmp_path))
    monkeypatch.setenv("VITALX_MODELS_DIR", str(tmp_path / "models"))
    monkeypatch.setenv("VITALX_ACTIVE_MODEL", MID)
    dev = {"model_id": MID, "cv_mean": {"auroc": 0.5}}
    (tmp_path / f"{MID}.json").write_text(json.dumps(dev))
    (tmp_path / "Not A Model.json").write_text("{}")  # not a valid model id
    (tmp_path / f"{MID}.policy.json").write_text("not json")
    d = client.get("/api/evidence/summary").json()
    assert d["active_model"] == MID and [m["model_id"] for m in d["models"]] == [MID]
    m = d["models"][0]
    assert m["development"] == dev and m["policy"] is None and m["test"] is None
    assert m["provenance"] is None and m["family"] == "hgb"
    assert d["test_evaluation"] == "pending" and d["features"]["count"] > 0
    assert len(d["protocol"]["sha256"]) == 64


def test_evidence_summary_marks_test_complete_only_with_a_test_record(tmp_path, monkeypatch):
    monkeypatch.setenv("VITALX_RESULTS_DIR", str(tmp_path))
    (tmp_path / f"{MID}.json").write_text("{}")
    assert client.get("/api/evidence/summary").json()["test_evaluation"] == "pending"
    (tmp_path / f"{MID}.test.json").write_text(json.dumps({"split": "test"}))
    assert client.get("/api/evidence/summary").json()["test_evaluation"] == "complete"


def test_evidence_summary_with_no_results(tmp_path, monkeypatch):
    monkeypatch.setenv("VITALX_RESULTS_DIR", str(tmp_path / "absent"))
    d = client.get("/api/evidence/summary").json()
    assert d["models"] == [] and d["test_evaluation"] == "pending"


def test_metadata_exposes_provenance_keys_only(tmp_path, monkeypatch):
    monkeypatch.setenv("VITALX_MODELS_DIR", str(tmp_path))
    (tmp_path / MID).mkdir()
    (tmp_path / MID / "metadata.json").write_text(json.dumps({"model_id": MID, "secret_path": "/x"}))
    meta = workspace._metadata(MID)
    assert meta is not None and meta["model_id"] == MID and "secret_path" not in meta


def test_guard_config_keeps_unsourced_checks_off():
    d = client.get("/api/guard/config").json()
    by = {x["kind"]: x for x in d["detectors"]}
    assert set(by) == {"missing", "stale", "frozen", "implausible", "suspicious_change", "drift"}
    assert all(by[k]["enabled"] for k in ("missing", "stale", "frozen"))
    for k in ("implausible", "suspicious_change", "drift"):
        assert by[k]["enabled"] is False and by[k]["status"].startswith("off")
    assert "never confirm a sensor failure" in d["note"]


def test_scenario_panel_publishes_simulator_bounds():
    d = client.get("/api/lab/scenarios", params={"hour": 3}).json()
    assert d["bounds"] == {k.value: {p: list(b) for p, b in v.items()} for k, v in PARAM_BOUNDS.items()}
    assert set(d["measurements"]) == set(SIMULATABLE)
