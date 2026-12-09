"""Read-only presentation endpoints for the CORE, GUARD and EVIDENCE workspaces.

They expose what is already recorded: aggregate development reports and policies in
experiments/results (committed, no patient data), model metadata (provenance only; the model
binary is never deserialized here), the frozen protocol's checksum and the GUARD detector
configuration. Nothing is computed from patient data, and no new metric is derived.
"""

from __future__ import annotations

import dataclasses
import hashlib
import json
import os
from pathlib import Path
from typing import Any

from fastapi import APIRouter

from vitalx.core import artifacts
from vitalx.core.features import FEATURE_NAMES, FEATURE_VERSION
from vitalx.api.portable import published
from vitalx.data import paths
from vitalx.guard.engine import GuardConfig

router = APIRouter(tags=["workspace"])
PROTOCOL = paths.REPO_ROOT / "docs" / "EVALUATION_PROTOCOL.md"
METADATA_KEYS = ("model_id", "created_at_utc", "config", "config_hash", "calibrated",
                 "artifact_sha256", "split_manifest_sha256", "git_commit", "sklearn_version")


def _results_dir() -> Path:
    return Path(os.environ.get("VITALX_RESULTS_DIR")
                or paths.REPO_ROOT / "experiments" / "results")


def _read(path: Path) -> dict[str, Any] | None:
    try:
        data = json.loads(path.read_text())
    except (FileNotFoundError, json.JSONDecodeError):
        return None
    return data if isinstance(data, dict) else None


def _model_ids() -> list[str]:
    d = _results_dir()
    if not d.is_dir():
        return []
    ids = {f.name.split(".")[0] for f in d.glob("*.json")}
    return sorted(i for i in ids if artifacts.MODEL_ID.fullmatch(i))


def _metadata(model_id: str) -> dict[str, Any] | None:
    meta = _read(artifacts.models_dir() / model_id / "metadata.json")
    return {k: meta.get(k) for k in METADATA_KEYS} if meta else None


@router.get("/api/evidence/summary")
def evidence_summary() -> dict[str, Any]:
    snapshot = published("evidence")
    if snapshot is not None:
        return snapshot
    d = _results_dir()
    models = []
    for mid in _model_ids():
        dev = _read(d / f"{mid}.json")
        models.append({
            "model_id": mid,
            "family": mid.split("-")[0],
            "development": dev,
            "policy": _read(d / f"{mid}.policy.json"),
            "dry_run": _read(d / f"{mid}.calibration-dryrun.json"),
            "test": _read(d / f"{mid}.test.json"),  # None until the frozen test run
            "provenance": _metadata(mid),
        })
    protocol = {"path": "docs/EVALUATION_PROTOCOL.md", "sha256": None}
    if PROTOCOL.is_file():
        protocol["sha256"] = hashlib.sha256(PROTOCOL.read_bytes()).hexdigest()
    return {
        "active_model": os.environ.get("VITALX_ACTIVE_MODEL"),
        "models": models,
        "protocol": protocol,
        "features": {"version": FEATURE_VERSION, "count": len(FEATURE_NAMES)},
        "test_evaluation": ("complete" if any(m["test"] for m in models) else "pending"),
        "note": "Development results only (train CV and calibration partition). The held-out "
                "test partition has not been evaluated unless test_evaluation is 'complete'.",
    }


@router.get("/api/guard/config")
def guard_config() -> dict[str, Any]:
    cfg = GuardConfig()
    c = dataclasses.asdict(cfg)
    return {
        "detectors": [
            {"kind": "missing", "enabled": True, "measurements": list(cfg.missing_measurements),
             "rule": "measurement absent in an hourly row"},
            {"kind": "stale", "enabled": True, "max_age_hours": c["max_age_hours"],
             "rule": "hours since the last observation exceed the limit"},
            {"kind": "frozen", "enabled": True, "run": cfg.frozen_run,
             "measurements": list(cfg.frozen_measurements),
             "rule": f"{cfg.frozen_run} consecutive identical observations"},
            {"kind": "implausible", "enabled": bool(cfg.plausible_ranges),
             "rule": "outside a cited plausible range",
             "status": None if cfg.plausible_ranges else
             "off: no cited reference ranges have been approved yet"},
            {"kind": "suspicious_change", "enabled": bool(cfg.abrupt_change),
             "rule": "change between consecutive observations above a limit",
             "status": None if cfg.abrupt_change else "off: limits not yet sourced"},
            {"kind": "drift", "enabled": bool(cfg.drift_slope),
             "rule": f"least-squares slope over the last {cfg.drift_window} observations",
             "status": None if cfg.drift_slope else "off: limits not yet sourced"},
        ],
        "note": "Flags mark patterns worth verifying. They never confirm a sensor failure; "
                "abnormal values can be real physiology.",
    }
