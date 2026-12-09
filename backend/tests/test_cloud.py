"""Cloud policy tests use generated credentials and no patient filesystem."""

import asyncio
import hashlib
import secrets
from pathlib import Path
from threading import Event

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from vitalx.api import cloud


@pytest.fixture
def service(monkeypatch, tmp_path):
    token, relay = secrets.token_urlsafe(32), secrets.token_urlsafe(32)
    monkeypatch.setenv("VITALX_JUDGE_SHA256", hashlib.sha256(token.encode()).hexdigest())
    monkeypatch.setenv("VITALX_RELAY_SECRET", relay)
    monkeypatch.setenv("VITALX_ACTIVE_MODEL", cloud.MODEL)
    monkeypatch.setenv("VITALX_PRIVATE_MODELS_DIR", str(tmp_path))
    monkeypatch.setattr(cloud, "verified_copy", lambda *args: None)
    monkeypatch.setattr(cloud.predict, "active_model", lambda: {"calibrated": True})
    with TestClient(cloud.app) as client:
        yield client, {"Authorization": "Bearer " + token, "X-Vitalx-Relay": relay}


def test_access_and_route_surface(service):
    client, headers = service
    assert client.get("/readyz").json() == {"status": "ok"}
    for auth in (
        {},
        {"Authorization": headers["Authorization"]},
        {"X-Vitalx-Relay": headers["X-Vitalx-Relay"]},
    ):
        assert client.get("/api/core/model", headers=auth).status_code == 401
    assert client.get("/api/monitor/patients", headers=headers).json()["historical"] == []
    for route in (
        "/docs",
        "/openapi.json",
        "/api/dataset/status",
        "/api/core/train",
        "/model.joblib",
    ):
        assert client.get(route, headers=headers).status_code == 404
    res = client.get("/api/health", headers={**headers, "origin": "https://example.org"})
    assert "access-control-allow-origin" not in res.headers
    assert res.headers["cache-control"] == "no-store"


def test_restricted_inputs(service):
    client, headers = service
    base = {"model_id": cloud.MODEL, "patient_ref": "SYN-001", "hour": 48}
    fault = {"kind": "scale", "measurement": "Temp", "params": {"factor": 0.85, "start_hour": 43}}
    for case in ("A-p000000", "SYN-999"):
        assert (
            client.get(
                "/api/monitor/timeline", params={**base, "patient_ref": case}, headers=headers
            ).status_code
            == 404
        )
        assert (
            client.post(
                "/api/lab/perturb",
                json={**base, "patient_ref": case, "scenario": fault},
                headers=headers,
            ).status_code
            == 404
        )
    for extra in (
        {"threshold": 0.1},
        {"hour": 49},
        {"scenarios": [fault] * 37},
        {"upload": "data"},
    ):
        assert (
            client.post(
                "/api/lab/stability", headers=headers, json={**base, "scenarios": [fault], **extra}
            ).status_code
            == 422
        )
    assert client.post("/api/lab/perturb", headers=headers, content=b"x" * 65537).status_code == 413


def test_per_judge_quota(service, monkeypatch):
    client, headers = service
    monkeypatch.setattr(cloud, "LIMIT", 2)
    for expected in (200, 200, 429):
        assert client.get("/api/health", headers=headers).status_code == expected


def test_timeout_keeps_worker_slot(service, monkeypatch):
    monkeypatch.setattr(cloud, "DEADLINE", 0.01)
    monkeypatch.setattr(cloud, "WORKERS", 1)

    release = Event()

    async def exercise():
        with pytest.raises(HTTPException) as timed:
            await cloud.score(release.wait, 5)
        assert timed.value.status_code == 504
        with pytest.raises(HTTPException) as busy:
            await cloud.score(lambda: 1)
        assert busy.value.status_code == 429
        release.set()
        async with asyncio.timeout(5):
            while cloud.app.state.jobs:
                await asyncio.sleep(0.01)
        monkeypatch.setattr(cloud, "DEADLINE", 5)
        assert await cloud.score(lambda: 2) == 2

    asyncio.run(exercise())


def test_rejects_untrusted_artifacts(tmp_path: Path):
    model = tmp_path / cloud.MODEL
    model.mkdir()
    (model / "model.joblib").write_bytes(b"unknown")
    destination = tmp_path / "verified"
    destination.mkdir()
    with pytest.raises(ValueError, match="mismatch"):
        cloud.verified_copy(tmp_path, destination)
    assert not (destination / cloud.MODEL / "model.joblib").exists()
