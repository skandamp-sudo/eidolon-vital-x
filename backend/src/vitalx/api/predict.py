"""MONITOR, CORE and LAB endpoints for the localhost demonstration.

* The active model is chosen by the operator via VITALX_ACTIVE_MODEL (a model id, never a
  path) and loaded through the checksum-verified artifact loader. Unset -> 503.
* Patients: historical replay is restricted to the calibration partition (development data).
  Training patients are never served, and the test partition is never served, so it stays
  untouched until the frozen evaluation. Explicitly synthetic cases (SYN-xxx) are always
  available and labelled as synthetic. Opt-in local Studio handles resolve separately.
* Data returned: hourly values of six monitored vitals for visualisation, risk, integrity
  flags. Never files, labs, demographics or identifiers beyond the dataset's patient ref.
* Threshold and instability delta default to the active model's policy (calibration-derived).
* Stability requests are bounded by schema limits and a time budget.
"""

from __future__ import annotations

import dataclasses
import math
import os
from functools import lru_cache
from typing import Any

import numpy as np
from fastapi import APIRouter, HTTPException, Query

from vitalx.api import studio_data
from vitalx.api.schemas import (
    PerturbRequest,
    PredictRequest,
    PredictResponse,
    StabilityRequest,
)
from vitalx.contracts import FaultKind, FaultScenario, FlagOrigin, IntegrityFlag, IntegrityKind
from vitalx.core import artifacts
from vitalx.core.models import TrainedModel
from vitalx.core.policy import load_policy
from vitalx.data import paths
from vitalx.data.features import LABEL_IDX, TIME_IDX, observed_history
from vitalx.data.ingest import Cohort
from vitalx.data.schema import EXPECTED_COLUMNS
from vitalx.data.split import read_manifest
from vitalx.guard.engine import GuardEngine
from vitalx.lab import synthetic
from vitalx.lab.faults import (
    MAX_HISTORY_HOURS,
    PARAM_BOUNDS,
    SIMULATABLE,
    apply_fault,
    scenario_id,
    validate,
)
from vitalx.lab.scenarios import default_panel
from vitalx.lab.stability import INSTABILITY_DELTA, assess_stability

router = APIRouter(tags=["prediction"])
SERVABLE_SPLITS = frozenset({"calibration"})
VIEW = ("HR", "O2Sat", "Temp", "SBP", "MAP", "Resp")
_VIEW_IDX = [EXPECTED_COLUMNS.index(m) for m in VIEW]
DEMO_PATIENTS_PER_GROUP = 12
MAX_FLAGS = 3000
DISCLAIMER = "Research prototype. Not a clinically validated diagnostic system."
FALLBACK_THRESHOLD = 0.5
ModelIdQ = Query(pattern=r"^[a-z0-9][a-z0-9-]{2,63}$")
PatientRefQ = Query(pattern=r"^(?:[AB]-p\d{6}|SYN-\d{3}|LW-H-[AB]-p\d{6}|LW-S-[a-f0-9]{32})$")


@lru_cache(maxsize=1)
def _cohort_index() -> tuple[Cohort, dict[str, int]]:
    manifest = read_manifest(paths.split_manifest_path())
    if os.getenv("VITALX_STUDIO_LOCAL") == "1" and set(manifest.values()) != {"calibration"}:
        raise HTTPException(503, "Studio replay requires a calibration-only prepared directory")
    cohort = Cohort.load(paths.cohort_path())
    index = {str(p): i for i, p in enumerate(cohort.patient_ids)
             if manifest.get(str(p)) in SERVABLE_SPLITS}
    return cohort, index


@lru_cache(maxsize=2)
def _model(model_id: str) -> tuple[TrainedModel, bool, dict[str, float] | None]:
    if os.getenv("VITALX_STUDIO_LOCAL") == "1" and model_id == studio_data.MODEL:
        studio_data.check_model(artifacts.models_dir())
    model, meta = artifacts.load_model(model_id)
    return model, bool(meta.get("calibrated")), load_policy(model_id)


def _active_model(model_id: str) -> tuple[TrainedModel, bool, dict[str, float] | None]:
    active = os.environ.get("VITALX_ACTIVE_MODEL")
    if not active:
        raise HTTPException(503, "no model is active")
    if model_id != active:
        raise HTTPException(404, "unknown model")
    return _model(model_id)


def _patient(patient_ref: str) -> tuple[np.ndarray, str]:
    """(rows, source) where source is 'synthetic' or 'historical'."""
    if patient_ref.startswith("LW-"):
        return studio_data.resolve(patient_ref)
    if patient_ref.startswith("SYN-"):
        if patient_ref not in synthetic.CASES:
            raise HTTPException(404, "unknown patient")
        return synthetic.synthetic_rows(patient_ref), "synthetic"
    if not paths.cohort_path().exists():
        raise HTTPException(503, "dataset not prepared")
    cohort, index = _cohort_index()
    i = index.get(patient_ref)
    if i is None:
        raise HTTPException(404, "unknown patient")
    return cohort.patient_rows(i)[:MAX_HISTORY_HOURS], "historical"


def _resolve(model_id: str, patient_ref: str) -> tuple[TrainedModel, bool,
                                                       dict[str, float] | None, np.ndarray, str]:
    if patient_ref.startswith("LW-") and model_id != studio_data.MODEL:
        raise HTTPException(422, "Studio histories require the frozen model")
    model, calibrated, policy = _active_model(model_id)
    rows, source = _patient(patient_ref)
    return model, calibrated, policy, rows, source


def _num(x: float, nd: int = 3) -> float | None:
    return round(float(x), nd) if math.isfinite(x) else None


def _series(a: np.ndarray, nd: int = 3) -> list[float | None]:
    return [_num(v, nd) for v in a]


def _flag_json(f: IntegrityFlag) -> dict[str, Any]:
    return {**dataclasses.asdict(f), "kind": f.kind.value, "origin": f.origin.value}


def _flags(rows: np.ndarray, measurements: tuple[str, ...], origin: FlagOrigin) -> list[dict]:
    """GUARD flags over the stay. Stale is evaluated causally at every hour (a value is stale
    relative to the hour being viewed); the other detectors run once over the whole stay."""
    engine = GuardEngine()
    keep = set(measurements)
    flags = [f for f in engine.assess(rows)
             if f.measurement in keep and f.kind is not IntegrityKind.STALE]
    for end in range(1, rows.shape[0] + 1):
        flags += [f for f in engine.assess(rows[:end])
                  if f.measurement in keep and f.kind is IntegrityKind.STALE]
    flags.sort(key=lambda f: (f.hour, f.measurement, f.kind.value))
    return [_flag_json(dataclasses.replace(f, origin=origin)) for f in flags[:MAX_FLAGS]]


def _new_flags(before: np.ndarray, after: np.ndarray, measurement: str) -> list[dict]:
    """Flags the simulated fault introduced: present on the faulted copy, absent on the record."""
    def key(f: dict) -> tuple:
        return f["hour"], f["kind"], f["detail"]

    seen = {key(f) for f in _flags(before, (measurement,), FlagOrigin.OBSERVED)}
    return [f for f in _flags(after, (measurement,), FlagOrigin.SIMULATED) if key(f) not in seen]


def _policy_view(policy: dict[str, float] | None) -> dict[str, Any]:
    if policy is None:
        return {"threshold": FALLBACK_THRESHOLD, "instability_delta": INSTABILITY_DELTA,
                "source": "fallback defaults (no policy file for this model)"}
    return {**policy, "source": "derived on the calibration partition"}


@router.get("/api/core/model")
def active_model() -> dict[str, Any]:
    """The active model and its policy: what the dashboard needs to start."""
    active = os.environ.get("VITALX_ACTIVE_MODEL")
    if not active:
        raise HTTPException(503, "no model is active")
    _, calibrated, policy = _model(active)
    return {"model_id": active, "calibrated": calibrated, "policy": _policy_view(policy),
            "disclaimer": DISCLAIMER}


@router.get("/api/monitor/patients")
def patients() -> dict[str, Any]:
    """Synthetic cases plus a small deterministic sample of calibration-partition stays."""
    synth = [{"patient_ref": c.ref, "source": "synthetic", "title": c.title,
              "description": c.description, "hours": c.hours} for c in synthetic.CASES.values()]
    historical: list[dict[str, Any]] = []
    if paths.cohort_path().exists():
        cohort, index = _cohort_index()
        groups: dict[tuple[str, bool], list[dict[str, Any]]] = {
            (h, s): [] for h in ("A", "B") for s in (True, False)}
        per_group = DEMO_PATIENTS_PER_GROUP // 2
        for ref in sorted(index):
            rows = cohort.patient_rows(index[ref])
            n = rows.shape[0]
            pos = np.flatnonzero(rows[:, LABEL_IDX] == 1)
            septic = pos.size > 0
            if not 24 <= n <= 240 or (septic and pos[0] < 12):
                continue
            g = groups[(ref[0], bool(septic))]
            if len(g) < per_group:
                g.append({"patient_ref": ref, "source": "historical", "hours": int(n),
                          "hospital": ref[0], "dataset_label_positive": bool(septic)})
            if all(len(g) >= per_group for g in groups.values()):
                break
        historical = [p for k in sorted(groups, key=lambda k: (not k[1], k[0]))
                      for p in groups[k]]
    return {"synthetic": synth, "historical": historical,
            "note": "Historical stays come from the calibration partition only (PhysioNet/CinC "
                    "2019). The test partition is never served."}


@router.get("/api/monitor/timeline")
def timeline(model_id: str = ModelIdQ, patient_ref: str = PatientRefQ) -> dict[str, Any]:
    model, calibrated, policy, rows, source = _resolve(model_id, patient_ref)
    risk = model.predict_hourly(rows)
    label = rows[:, LABEL_IDX]
    return {
        "model_id": model_id, "patient_ref": patient_ref, "source": source,
        "calibrated": calibrated, "policy": _policy_view(policy),
        "hours": _series(rows[:, TIME_IDX], 0),
        "vitals": {m: _series(rows[:, i]) for m, i in zip(VIEW, _VIEW_IDX, strict=True)},
        "risk": _series(risk, 5),
        "dataset_label": None if source == "synthetic" else _series(label, 0),
        "flags": _flags(rows, VIEW, FlagOrigin.OBSERVED),
        "notes": [
            "Risk at each hour uses only rows recorded up to that hour.",
            ("Integrity flags mark patterns worth verifying; they never assert a sensor is "
             "defective, and abnormal values can be real physiology."),
            *(["SYNTHETIC: generated case, not a real patient."] if source == "synthetic"
              else []),
        ],
        "disclaimer": DISCLAIMER,
    }


@router.post("/api/core/predict", response_model=PredictResponse)
def predict(req: PredictRequest) -> PredictResponse:
    model, calibrated, _, rows, _ = _resolve(req.model_id, req.patient_ref)
    hist = observed_history(rows, req.hour)
    risk = float(model.predict_hourly(hist)[-1]) if hist.shape[0] else float("nan")
    return PredictResponse(model_id=req.model_id, patient_ref=req.patient_ref, hour=req.hour,
                           risk=risk if math.isfinite(risk) else None, calibrated=calibrated)


@router.get("/api/lab/scenarios")
def scenarios(hour: int = Query(ge=1, le=MAX_HISTORY_HOURS)) -> dict[str, Any]:
    return {"hour": hour,
            "scenarios": [{"id": scenario_id(s), "measurement": s.measurement,
                           "kind": s.kind.value, "params": s.params, "rationale": s.rationale}
                          for s in default_panel(hour)],
            "bounds": {k.value: {p: list(b) for p, b in v.items()}
                       for k, v in PARAM_BOUNDS.items()},
            "measurements": sorted(SIMULATABLE),
            "note": "Engineering scenario panel for sensitivity analysis; magnitudes are not "
                    "clinically validated."}


def _scenario(s: Any) -> FaultScenario:
    return FaultScenario(s.measurement, FaultKind(s.kind), dict(s.params))


@router.post("/api/lab/perturb")
def perturb(req: PerturbRequest) -> dict[str, Any]:
    """Baseline versus perturbed trajectory for one simulated fault, up to the given hour."""
    model, calibrated, _, rows, source = _resolve(req.model_id, req.patient_ref)
    hist = observed_history(rows, req.hour)
    if hist.shape[0] == 0:
        raise HTTPException(422, "no recorded rows at or before this hour")
    s = _scenario(req.scenario)
    try:
        validate(s)
        faulted = apply_fault(hist, s)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from None
    c = EXPECTED_COLUMNS.index(s.measurement)
    return {
        "model_id": req.model_id, "patient_ref": req.patient_ref, "source": source,
        "calibrated": calibrated, "hour": req.hour, "scenario_id": scenario_id(s),
        "measurement": s.measurement, "hours": _series(hist[:, TIME_IDX], 0),
        "baseline_values": _series(hist[:, c]), "perturbed_values": _series(faulted[:, c]),
        "baseline_risk": _series(model.predict_hourly(hist), 5),
        "perturbed_risk": _series(model.predict_hourly(faulted), 5),
        "simulated_flags": _new_flags(hist, faulted, s.measurement),
        "note": "SIMULATED fault. simulated_flags lists only the integrity flags the fault "
                "introduced; they describe the simulation, not the recorded measurements.",
        "disclaimer": DISCLAIMER,
    }


@router.post("/api/lab/stability")
def stability(req: StabilityRequest) -> dict[str, Any]:
    if req.patient_ref.startswith("LW-") and req.threshold is not None:
        raise HTTPException(422, "Studio histories require the frozen threshold")
    model, calibrated, policy, rows, source = _resolve(req.model_id, req.patient_ref)
    pv = _policy_view(policy)
    threshold = pv["threshold"] if req.threshold is None else req.threshold
    try:
        report = assess_stability(model, rows, req.hour, [_scenario(s) for s in req.scenarios],
                                  threshold, instability_delta=pv["instability_delta"])
    except ValueError as exc:  # invalid scenario parameters: safe, user-facing message
        raise HTTPException(422, str(exc)) from None
    except TimeoutError:
        raise HTTPException(503, "stability assessment exceeded its time budget") from None
    lo, hi = report.empirical_range
    return {
        "model_id": req.model_id, "patient_ref": req.patient_ref, "hour": req.hour,
        "source": source, "calibrated": calibrated,
        "baseline_risk": _num(report.baseline_risk, 5),
        "scenario_risks": {k: _num(v, 5) for k, v in report.scenario_risks.items()},
        "empirical_range": [_num(lo, 5), _num(hi, 5)],
        "range_note": "Sensitivity over the tested scenarios only; not a confidence interval.",
        "threshold": report.threshold,
        "instability_delta": pv["instability_delta"],
        "policy_source": pv["source"],
        "crosses_threshold": report.crosses_threshold,
        "measurement_ranking": [[m, round(d, 5)] for m, d in report.measurement_ranking],
        "verdict": report.verdict.value,
        "disclaimer": DISCLAIMER,
    }
