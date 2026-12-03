"""Prediction and stability endpoints.

* The active model is chosen by the operator via VITALX_ACTIVE_MODEL (a model id, never a
  path) and loaded through the checksum-verified artifact loader. Unset -> 503.
* Patients are looked up by ID in the local cohort, restricted to the calibration and test
  partitions (never training patients, never uploaded data). Responses carry risk values
  only, never raw measurements.
* Stability requests are bounded by schema limits and a time budget.
"""

from __future__ import annotations

import math
import os
from functools import lru_cache
from typing import Any

import numpy as np
from fastapi import APIRouter, HTTPException

from vitalx.api.schemas import PredictRequest, PredictResponse, StabilityRequest
from vitalx.contracts import FaultKind, FaultScenario
from vitalx.core import artifacts
from vitalx.core.models import TrainedModel
from vitalx.data import paths
from vitalx.data.features import observed_history
from vitalx.data.ingest import Cohort
from vitalx.data.split import read_manifest
from vitalx.lab.stability import assess_stability

router = APIRouter(tags=["prediction"])
SERVABLE_SPLITS = frozenset({"calibration", "test"})


@lru_cache(maxsize=1)
def _cohort_index() -> tuple[Cohort, dict[str, int]]:
    cohort = Cohort.load(paths.cohort_path())
    manifest = read_manifest(paths.split_manifest_path())
    index = {str(p): i for i, p in enumerate(cohort.patient_ids)
             if manifest.get(str(p)) in SERVABLE_SPLITS}
    return cohort, index


@lru_cache(maxsize=2)
def _model(model_id: str) -> tuple[TrainedModel, bool]:
    model, meta = artifacts.load_model(model_id)
    return model, bool(meta.get("calibrated"))


def _resolve(model_id: str, patient_ref: str) -> tuple[TrainedModel, bool, np.ndarray]:
    active = os.environ.get("VITALX_ACTIVE_MODEL")
    if not active:
        raise HTTPException(503, "no model is active")
    if model_id != active:
        raise HTTPException(404, "unknown model")
    if not paths.cohort_path().exists():
        raise HTTPException(503, "dataset not prepared")
    cohort, index = _cohort_index()
    i = index.get(patient_ref)
    if i is None:
        raise HTTPException(404, "unknown patient")
    model, calibrated = _model(model_id)
    return model, calibrated, cohort.patient_rows(i)


def _finite_or_none(x: float) -> float | None:
    return x if math.isfinite(x) else None


@router.post("/api/core/predict", response_model=PredictResponse)
def predict(req: PredictRequest) -> PredictResponse:
    model, calibrated, rows = _resolve(req.model_id, req.patient_ref)
    hist = observed_history(rows, req.hour)
    risk = float(model.predict_hourly(hist)[-1]) if hist.shape[0] else float("nan")
    return PredictResponse(model_id=req.model_id, patient_ref=req.patient_ref, hour=req.hour,
                           risk=_finite_or_none(risk), calibrated=calibrated)


@router.post("/api/lab/stability")
def stability(req: StabilityRequest) -> dict[str, Any]:
    model, calibrated, rows = _resolve(req.model_id, req.patient_ref)
    scenarios = [FaultScenario(s.measurement, FaultKind(s.kind), dict(s.params))
                 for s in req.scenarios]
    try:
        report = assess_stability(model, rows, req.hour, scenarios, req.threshold)
    except ValueError as exc:  # invalid scenario parameters: safe, user-facing message
        raise HTTPException(422, str(exc)) from None
    except TimeoutError:
        raise HTTPException(503, "stability assessment exceeded its time budget") from None
    lo, hi = report.empirical_range
    return {
        "model_id": req.model_id, "patient_ref": req.patient_ref, "hour": req.hour,
        "calibrated": calibrated,
        "baseline_risk": _finite_or_none(report.baseline_risk),
        "scenario_risks": {k: _finite_or_none(v) for k, v in report.scenario_risks.items()},
        "empirical_range": [_finite_or_none(lo), _finite_or_none(hi)],
        "range_note": "Sensitivity over the tested scenarios only; not a confidence interval.",
        "threshold": report.threshold,
        "crosses_threshold": report.crosses_threshold,
        "measurement_ranking": report.measurement_ranking,
        "verdict": report.verdict.value,
        "disclaimer": "Research prototype. Not a clinically validated diagnostic system.",
    }
