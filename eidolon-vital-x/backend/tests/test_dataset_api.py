import json

import pytest
from fastapi.testclient import TestClient

from vitalx.api.app import app
from vitalx.data import pipeline


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("VITALX_DATA_DIR", str(tmp_path))
    return TestClient(app)


def test_unavailable_dataset(client):
    r = client.get("/api/dataset/status")
    assert r.status_code == 200
    body = r.json()
    assert body["ready"] is False and body["patients"] is None
    assert "acquire" in body["message"]
    assert client.get("/api/dataset/summary").status_code == 503


def test_pipeline_then_api(client, tmp_path, synthetic_raw, monkeypatch):
    raw = tmp_path / "raw"
    synthetic_raw.rename(raw)  # fixture lives in the same tmp_path
    (raw / "PROVENANCE.json").write_text(json.dumps({
        "acquired_at_utc": "test", "files_verified": 120, "files_failed": 0,
        "manifest_sha256": "x", "license_page_states": "x", "license_file_states": "x"}))
    s = pipeline.run(raw, tmp_path / "processed")
    assert s["overall"]["patients"] == 120
    assert s["splits"]["patient_overlap"] == 0
    assert sum(d["patients"] for d in s["splits"]["detail"].values()) == 120

    status = client.get("/api/dataset/status").json()
    assert status["ready"] is True and status["patients"] == 120

    summary = client.get("/api/dataset/summary").json()
    assert summary["overall"]["hourly_rows"] == s["overall"]["hourly_rows"]
    text = json.dumps(summary)
    assert "A-p0" not in text and "B-p0" not in text  # no patient identifiers or records
