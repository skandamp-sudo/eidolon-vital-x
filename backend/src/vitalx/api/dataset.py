"""Dataset readiness and aggregate statistics. Serves the precomputed summary only;
never reads raw records and never returns per-patient data."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from fastapi import APIRouter, HTTPException

from vitalx.api.portable import published
from vitalx.data import paths

router = APIRouter(prefix="/api/dataset", tags=["dataset"])

_cache: dict[str, tuple[float, dict[str, Any]]] = {}


def _load_summary(path: Path) -> dict[str, Any] | None:
    try:
        mtime = path.stat().st_mtime
    except FileNotFoundError:
        return None
    hit = _cache.get(str(path))
    if hit and hit[0] == mtime:
        return hit[1]
    data = json.loads(path.read_text())
    _cache[str(path)] = (mtime, data)
    return data


@router.get("/status")
def status() -> dict[str, Any]:
    raw = paths.raw_dir()
    artifacts = {
        "raw_provenance": (raw / "PROVENANCE.json").exists(),
        "cohort": paths.cohort_path().exists(),
        "split_manifest": paths.split_manifest_path().exists(),
        "summary": paths.summary_path().exists(),
    }
    ready = all(artifacts.values())
    summary = _load_summary(paths.summary_path()) if artifacts["summary"] else None
    return {
        "ready": ready,
        "artifacts": artifacts,
        "message": "dataset processed and partitioned" if ready else
        "dataset not prepared: run `python -m vitalx.data.acquire` then `python -m vitalx.data.pipeline`",
        "generated_at_utc": summary.get("generated_at_utc") if summary else None,
        "patients": summary["ingestion"]["usable_patients"] if summary else None,
    }


@router.get("/summary")
def summary() -> dict[str, Any]:
    snapshot = published("dataset")
    if snapshot is not None:
        return snapshot
    data = _load_summary(paths.summary_path())
    if data is None:
        raise HTTPException(status_code=503, detail="dataset summary not available; see /api/dataset/status")
    return data
