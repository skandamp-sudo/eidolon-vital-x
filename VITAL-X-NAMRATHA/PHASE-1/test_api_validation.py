"""Starter for: backend/tests/qa/test_api_validation.py (Namratha G R). Complete the TODOs."""

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from vitalx.api.app import app
from vitalx.api.schemas import PredictRequest

VALID = {"model_id": "hgb-abc123", "patient_ref": "A-p000001", "hour": 5}


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("VITALX_DATA_DIR", str(tmp_path))  # empty folder = no dataset
    return TestClient(app, raise_server_exceptions=False)


def test_valid_predict_request_accepted():
    assert PredictRequest(**VALID).hour == 5


@pytest.mark.parametrize("bad_hour", [0, -1, 401])
def test_predict_request_rejects_bad_hour(bad_hour):
    with pytest.raises(ValidationError):
        PredictRequest(**{**VALID, "hour": bad_hour})


# TODO 1: parametrized test for bad model_id values ("../etc", "HGB-ABC", "x", "a" * 80)
# TODO 2: parametrized test for bad patient_ref values ("../x", "A-p1", "C-p000001", "")
# TODO 3: extra field {"admin": True} is rejected
# TODO 4: StabilityRequest with 0 and with 65 scenarios is rejected
# TODO 5: StabilityRequest threshold -0.1, 1.1, float("nan") rejected
# TODO 6: FaultScenarioIn with kind "explode", 5 params, or a float("inf") value rejected


def test_summary_without_data_is_503(client):
    r = client.get("/api/dataset/summary")
    assert r.status_code == 503
    # TODO 7: assert the body does not contain "/Users" or "data/"


# TODO 8: POST/PUT/DELETE/PATCH on /api/dataset/summary return 405
# TODO 9: a 70,000-byte POST body returns 413
# TODO 10: no response body in your tests contains "Traceback"
