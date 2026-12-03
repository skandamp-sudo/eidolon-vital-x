"""Starter for: backend/tests/qa/test_security_regression.py (Namratha G R). Complete the TODOs."""

import pytest
from fastapi.testclient import TestClient

from vitalx.api import dataset
from vitalx.api.app import app


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("VITALX_DATA_DIR", str(tmp_path))
    dataset._cache.clear()
    return TestClient(app, raise_server_exceptions=False)


def test_csp_present(client):
    csp = client.get("/api/health").headers["content-security-policy"]
    assert "default-src 'self'" in csp and "frame-ancestors 'none'" in csp


# TODO 1: x-frame-options == DENY, x-content-type-options == nosniff
# TODO 2: CORS: allowed origin echoed; evil origin not; never "*"
# TODO 3: 405 for POST/PUT/DELETE/PATCH on each of /api/health, /api/dataset/status, /api/dataset/summary
# TODO 4: 413 for a 64 * 1024 + 1 byte body
# TODO 5: corrupt summary JSON -> 500 with exactly {"detail": "internal server error"}
# TODO 6: traversal paths (plain and %2e%2e-encoded) -> 404
# TODO 7: artifacts.load_model("../x") raises ValueError; a tampered model.joblib is refused
# TODO 8: summary built from synthetic data (see tests/conftest.py synthetic_raw) has no "A-p0"
