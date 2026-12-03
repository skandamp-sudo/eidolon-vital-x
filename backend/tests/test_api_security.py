import pytest
from fastapi.testclient import TestClient

from vitalx.api import dataset
from vitalx.api.app import app


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("VITALX_DATA_DIR", str(tmp_path))
    return TestClient(app, raise_server_exceptions=False)


def test_security_headers_present(client):
    r = client.get("/api/health")
    assert r.headers["x-content-type-options"] == "nosniff"
    assert r.headers["x-frame-options"] == "DENY"
    assert "default-src 'self'" in r.headers["content-security-policy"]


def test_cors_allows_only_listed_origin(client):
    ok = client.get("/api/health", headers={"Origin": "http://127.0.0.1:5173"})
    assert ok.headers.get("access-control-allow-origin") == "http://127.0.0.1:5173"
    bad = client.get("/api/health", headers={"Origin": "https://evil.example"})
    assert "access-control-allow-origin" not in bad.headers


@pytest.mark.parametrize("method", ["post", "put", "delete", "patch"])
def test_write_methods_rejected(client, method):
    r = getattr(client, method)("/api/dataset/summary")
    assert r.status_code == 405


def test_oversized_body_rejected(client):
    r = client.post("/api/dataset/summary", content=b"x" * (64 * 1024 + 1))
    assert r.status_code == 413


def test_unknown_path_and_traversal_are_404(client):
    assert client.get("/api/dataset/../../etc/passwd").status_code == 404
    assert client.get("/api/dataset/raw/training_setA/p000001.psv").status_code == 404


def test_streamed_request_has_same_size_limit(client):
    from vitalx.api.security import MAX_BODY_BYTES

    body = iter([b" " * MAX_BODY_BYTES, b" "])
    response = client.post("/api/core/predict", content=body,
                           headers={"Content-Type": "application/json"})
    assert response.status_code == 413
    assert response.headers["x-content-type-options"] == "nosniff"


def test_internal_error_hides_details(client, monkeypatch, tmp_path):
    (tmp_path / "processed").mkdir()
    (tmp_path / "processed" / "dataset_summary.json").write_text("{not json")
    dataset._cache.clear()
    r = client.get("/api/dataset/summary")
    assert r.status_code == 500
    assert r.json() == {"detail": "internal server error"}
    assert "Traceback" not in r.text and "JSONDecodeError" not in r.text
