"""Additional research routes registered only behind the local Studio boundary."""

from typing import Annotated, Literal

import numpy as np
from fastapi import APIRouter, HTTPException
from pydantic import Field

from vitalx.api import predict, studio_data
from vitalx.api.schemas import PredictRequest
from vitalx.core.features import patient_features
from vitalx.data.features import observed_history
from vitalx.guard.research import VERSION, assess
from vitalx.lab import flip
from vitalx.lab.physical import UNITS, physical_panel, transform

router = APIRouter()


class FlipRequest(PredictRequest):
    channel: Literal["HR", "O2Sat", "Temp", "SBP", "MAP", "Resp"]
    radius: Annotated[float, Field(gt=0, le=50)]
    window: Annotated[int, Field(ge=1, le=48)] = 6
    budget: Annotated[int, Field(ge=5, le=65)] = 33


def resolve(req: PredictRequest):
    if req.model_id != studio_data.MODEL:
        raise HTTPException(422, "Research requires the pinned HGB")
    model, calibrated, policy, rows, _ = predict._resolve(req.model_id, req.patient_ref)
    if not calibrated or not policy:
        raise HTTPException(503, "Frozen calibrated policy unavailable")
    history = observed_history(rows, req.hour)
    if not 1 <= len(history) <= 400:
        raise HTTPException(422, "No bounded history for this hour")
    return model, policy["threshold"], history


@router.post("/api/lab/flip")
def flip_search(req: FlipRequest):
    model, tau, history = resolve(req)
    try:
        return flip.assess(model, history, tau, req.channel, req.radius, req.window, req.budget)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from None
    except TimeoutError:
        raise HTTPException(503, "Flip search exceeded its time budget") from None


@router.post("/api/guard/research")
def guard(req: PredictRequest):
    _, _, history = resolve(req)
    return {"version": VERSION, "findings": assess(history)}


@router.post("/api/lab/physical")
def physical(req: PredictRequest):
    model, tau, h = resolve(req)
    panel = physical_panel()
    features = [patient_features(h)[-1]]
    features.extend(patient_features(transform(h, item))[-1] for item in panel)
    scores = model.predict_features(np.stack(features))
    if not np.isfinite(scores).all():
        raise HTTPException(503, "Incomplete panel")
    base = float(scores[0])
    return {
        "threshold": tau,
        "baseline": base,
        "scenarios": [
            {
                "name": item.name,
                "risk": float(p),
                "crossed": bool((p >= tau) != (base >= tau)),
                "provenance": item.provenance,
                "kind": item.kind,
                "units": {name: UNITS[name] for name, _ in item.shifts},
            }
            for item, p in zip(panel, scores[1:], strict=True)
        ],
    }
