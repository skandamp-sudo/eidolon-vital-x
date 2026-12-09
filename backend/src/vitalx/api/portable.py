"""Published results for local installations without clinical data."""
import hashlib
import json
import os
from functools import lru_cache
from pathlib import Path
from typing import Any


@lru_cache(maxsize=1)
def _snapshot() -> dict[str, Any]:
    blob = (Path(__file__).resolve().parents[3] / "cloud" / "aggregates.json").read_bytes()
    if hashlib.sha256(blob).hexdigest() != "8c2178ecc0d67bff2cbc1251c840a76def64fbcbf2bf18e82a50eedfd82a6fcb":
        raise ValueError("Published aggregate checksum mismatch")
    return json.loads(blob)


def published(key: str) -> dict[str, Any] | None:
    return _snapshot()[key] if os.getenv("VITALX_PORTABLE") == "1" else None
