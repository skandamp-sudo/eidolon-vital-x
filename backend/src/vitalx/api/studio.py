"""Local-only Data Studio. Uploaded historical observations never leave the browser."""

from __future__ import annotations

import csv
import math
import os
from typing import Annotated, Any

import numpy as np
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from vitalx.api import predict
from vitalx.api import studio_data as data

router = APIRouter(prefix="/api/studio")


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    key: Annotated[str, Field(pattern="^[a-f0-9]{64}$")] | None = None
    synthetic_csv: Annotated[str, Field(max_length=data.MAX_BYTES)] | None = None


@router.get("/schema")
def schema() -> dict[str, Any]:
    return {
        "fields": data.FIELDS,
        "synthetic_header": data.SYN_HEADER,
        "channels": data.CHANNELS,
        "max_hours": data.MAX_HOURS,
        "max_bytes": data.MAX_BYTES,
    }


@router.get("/library")
def library() -> list[dict[str, Any]]:
    if os.getenv("VITALX_PORTABLE") == "1" and not os.getenv("VITALX_STUDIO_SOURCE"):
        return []
    return [stay.details for stay in data.catalog().values()]


def validated(item: Input) -> tuple[np.ndarray, str]:
    if (item.key is None) == (item.synthetic_csv is None):
        raise HTTPException(422, "Choose one historical fingerprint or a synthetic template")
    if item.key is not None:
        stay = data.catalog().get(item.key)
        if not stay:
            raise HTTPException(422, "This history is outside the approved calibration library")
        return stay.rows, stay.ref
    try:
        return data.parse_table(item.synthetic_csv or "", True), "Synthetic history"
    except (ValueError, csv.Error) as exc:
        raise HTTPException(422, str(exc)) from None


@router.post("/preview")
def preview(item: Input) -> dict[str, Any]:
    rows, title = validated(item)
    return {
        "title": title,
        "hours": len(rows),
        "fields": list(data.FIELDS),
        "rows": [[float(v) if math.isfinite(v) else None for v in row[:-1]] for row in rows],
    }


@router.post("/process")
def process(item: Input) -> dict[str, Any]:
    rows, title = validated(item)
    if os.getenv("VITALX_ACTIVE_MODEL") != data.MODEL:
        raise HTTPException(503, "Frozen LIVEWIRE model is unavailable")
    try:
        model, calibrated, policy = predict._active_model(data.MODEL)
        if not calibrated or not policy:
            raise ValueError("Frozen policy unavailable")
        risk = float(model.predict_hourly(rows)[-1])
    except (OSError, ValueError, KeyError, TypeError):
        raise HTTPException(503, "Frozen model files could not be verified") from None
    if not math.isfinite(risk):
        raise HTTPException(503, "No calibrated prediction available")
    ref = "LW-H-" + title if item.key else data.retain(rows)
    return {
        "patient_ref": ref,
        "title": title,
        "hour": int(rows[-1, -2]),
        "model_id": data.MODEL,
        "risk": round(risk, 5),
        "threshold": policy["threshold"],
        "calibrated": True,
    }
