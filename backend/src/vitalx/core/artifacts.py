"""Model serialization with provenance and guarded loading.

Artifacts live only in <repo>/models/<model_id>/ (gitignored): model.joblib + metadata.json.
Loading accepts a model_id (never a path), checks it against a strict pattern, confines it to
the models directory, and verifies the SHA-256 recorded at save time before unpickling.
Pickle-based formats execute code on load: only load artifacts this project created.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import subprocess
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import joblib
import sklearn

from vitalx.core.models import TrainedModel
from vitalx.data import paths

MODEL_ID = re.compile(r"^[a-z0-9][a-z0-9-]{2,63}$")


def models_dir() -> Path:
    return Path(os.environ.get("VITALX_MODELS_DIR", paths.REPO_ROOT / "models"))


def _model_path(model_id: str) -> Path:
    if not MODEL_ID.fullmatch(model_id):
        raise ValueError("invalid model id")
    root = models_dir().resolve()
    p = (root / model_id).resolve()
    if p.parent != root:
        raise ValueError("invalid model id")
    return p


def _git_commit() -> str | None:
    try:
        return subprocess.run(["git", "-C", str(paths.REPO_ROOT), "rev-parse", "HEAD"],
                              capture_output=True, text=True, timeout=5, check=True).stdout.strip()
    except (OSError, subprocess.SubprocessError):
        return None


def _sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def save_model(model: TrainedModel, extra: dict[str, Any] | None = None) -> str:
    model_id = f"{model.config.model}-{model.config.config_hash()}"
    d = _model_path(model_id)
    d.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, d / "model.joblib")
    manifest = paths.split_manifest_path()
    meta = {
        "model_id": model_id,
        "created_at_utc": datetime.now(UTC).isoformat(timespec="seconds"),
        "config": json.loads(model.config.to_json()),
        "config_hash": model.config.config_hash(),
        "calibrated": model.calibrator is not None,
        "artifact_sha256": _sha256(d / "model.joblib"),
        "split_manifest_sha256": _sha256(manifest) if manifest.exists() else None,
        "git_commit": _git_commit(),
        "sklearn_version": sklearn.__version__,
        **(extra or {}),
    }
    (d / "metadata.json").write_text(json.dumps(meta, indent=2) + "\n")
    return model_id


def load_model(model_id: str) -> tuple[TrainedModel, dict[str, Any]]:
    d = _model_path(model_id)
    meta = json.loads((d / "metadata.json").read_text())
    if _sha256(d / "model.joblib") != meta["artifact_sha256"]:
        raise ValueError("model artifact checksum mismatch; refusing to load")
    if meta.get("sklearn_version") != sklearn.__version__:
        raise ValueError("model was saved with a different scikit-learn version")
    model = joblib.load(d / "model.joblib")
    if not isinstance(model, TrainedModel):
        raise TypeError("artifact is not a TrainedModel")
    return model, meta
