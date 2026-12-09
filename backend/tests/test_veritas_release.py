import hashlib
import json
import runpy
from pathlib import Path

from fastapi.testclient import TestClient

from vitalx.api import studio_data


def test_public_research_artifacts_reconcile():
    root = Path(__file__).resolve().parents[2]
    out = root / "artifacts/veritas"
    pins = json.loads((out / "ARTIFACT-INTEGRITY.json").read_text())["before_phase_0"]
    for name, expected in pins.items():
        if name.startswith(("data/", "artifacts/round1/")):
            continue  # private manifest checks run in the offline experiment
        assert hashlib.sha256((root / name).read_bytes()).hexdigest() == expected
    report = json.loads((out / "BASELINE-COMPARISON.json").read_text())
    assert (
        hashlib.sha256((out / "RESEARCH-PROTOCOL.md").read_bytes()).hexdigest()
        == report["protocol_sha256"]
    )
    counts = json.loads((out / "POSITIVE-NEGATIVE-FAULT-RESULTS.json").read_text())
    induced = sum(x["induced"] for x in counts.values())
    assert all(
        sum(x[k] for k in ["induced", "corrected", "unchanged_correct", "unchanged_wrong"])
        == x["scorable"]
        for x in counts.values()
    )
    for policy in report["policies"].values():
        assert policy["induced_flagged"] + policy["induced_missed"] == induced
    assert report["policies"]["band_matched"]["reviews"] == report["policies"]["V1"]["reviews"]


def test_local_research_concurrency_and_validation(monkeypatch):
    from importlib.util import find_spec

    from vitalx.api import predict

    root = Path(__file__).resolve().parents[2]
    monkeypatch.setenv("VITALX_STUDIO_LOCAL", "1")
    monkeypatch.setenv("VITALX_ACTIVE_MODEL", studio_data.MODEL)
    monkeypatch.setenv("VITALX_MODELS_DIR", str(root / "release-models"))
    spec = find_spec("vitalx.api.app")
    assert spec and spec.origin
    ns = runpy.run_path(spec.origin)
    app, slots = ns["app"], ns["slots"]
    args = {
        "patient_ref": "SYN-002",
        "model_id": studio_data.MODEL,
        "hour": 37,
        "channel": "Temp",
        "radius": 0.1,
    }
    predict._model.cache_clear()
    try:
        with TestClient(app, base_url="http://127.0.0.1", client=("127.0.0.1", 5000)) as c:
            assert c.post("/api/lab/flip", json={**args, "budget": 10000}).status_code == 422
            assert (
                c.post(
                    "/api/lab/flip", json=args, headers={"origin": "https://example.org"}
                ).status_code
                == 403
            )
            slots.acquire()
            slots.acquire()
            try:
                assert c.post("/api/lab/flip", json=args).status_code == 429
            finally:
                slots.release()
                slots.release()
            r = c.post("/api/lab/flip", json=args)
            assert r.status_code == 200 and r.json()["delta"] < 0
        monkeypatch.delenv("VITALX_STUDIO_LOCAL")
        assert (
            TestClient(runpy.run_path(spec.origin)["app"])
            .post("/api/lab/flip", json=args)
            .status_code
            == 404
        )
    finally:
        predict._model.cache_clear()
