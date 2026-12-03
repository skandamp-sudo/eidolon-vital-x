import numpy as np
import pytest
from pydantic import ValidationError

from vitalx.api.schemas import PredictRequest, StabilityRequest
from vitalx.contracts import FaultKind, FaultScenario, FlagOrigin, IntegrityKind
from vitalx.data.ingest import COL
from vitalx.guard.engine import GuardConfig, GuardEngine
from vitalx.lab.faults import apply_fault, scenario_id


def history(hr):
    h = np.full((len(hr), 41), np.nan)
    h[:, COL["ICULOS"]] = np.arange(1, len(hr) + 1)
    h[:, COL["HR"]] = hr
    return h


def kinds(flags, m="HR"):
    return {f.kind for f in flags if f.measurement == m}


# ------------------------------------------------------------------ GUARD
def test_guard_flags_are_observed_and_do_not_modify_input():
    h = history([80, 80, 80, 80, 80, 80])
    before = h.copy()
    flags = GuardEngine().assess(h)
    assert np.array_equal(h, before, equal_nan=True)
    assert IntegrityKind.FROZEN in kinds(flags)
    assert all(f.origin is FlagOrigin.OBSERVED for f in flags)
    assert not any("defect" in f.detail or "fault" in f.detail for f in flags)


def test_guard_missing_and_stale():
    flags = GuardEngine().assess(history([80, np.nan, np.nan, np.nan, np.nan, np.nan]))
    assert IntegrityKind.MISSING in kinds(flags) and IntegrityKind.STALE in kinds(flags)


def test_guard_configured_clinical_checks_only():
    h = history([80, 82, 140, 141, 142, 143, 144, 145])
    assert not {IntegrityKind.SUSPICIOUS_CHANGE, IntegrityKind.DRIFT,
                IntegrityKind.IMPLAUSIBLE} & kinds(GuardEngine().assess(h))
    cfg = GuardConfig(abrupt_change={"HR": 30}, drift_slope={"HR": 5},
                      plausible_ranges={"HR": (20, 130)})
    k = kinds(GuardEngine(cfg).assess(h))
    assert {IntegrityKind.SUSPICIOUS_CHANGE, IntegrityKind.IMPLAUSIBLE} <= k
    assert IntegrityKind.DRIFT not in k  # last 6 observations rise only ~1/h
    ramp = history([80, 88, 96, 104, 112, 120])  # +8/h, never > 30 per step
    assert kinds(GuardEngine(cfg).assess(ramp)) & {IntegrityKind.DRIFT,
                                                     IntegrityKind.SUSPICIOUS_CHANGE} == {
        IntegrityKind.DRIFT}


@pytest.mark.parametrize("bad", [
    {"plausible_ranges": {"HR": (130, 20)}},
    {"plausible_ranges": {"HR": (0, float("inf"))}},
    {"abrupt_change": {"NotAVital": 1}},
    {"drift_slope": {"HR": -1}},
    {"frozen_run": 1},
])
def test_guard_config_rejects_invalid(bad):
    with pytest.raises(ValueError):
        GuardConfig(**bad)


# -------------------------------------------------------------------- LAB
def test_faults_are_deterministic_bounded_and_copy():
    h = history([80.0] * 10)
    s = FaultScenario("HR", FaultKind.DRIFT, {"start_hour": 3, "rate_per_hour": 2})
    a, b = apply_fault(h, s), apply_fault(h, s)
    assert np.array_equal(a, b, equal_nan=True) and (h[:, COL["HR"]] == 80).all()
    assert a[-1, COL["HR"]] == 80 + 2 * (10 - 3)
    assert scenario_id(s) == "HR:drift(rate_per_hour=2,start_hour=3)"


def test_each_fault_kind():
    h = history([70.0, 71, 72, 73, 74, 75])
    hr = COL["HR"]
    drop = apply_fault(h, FaultScenario("HR", FaultKind.DROPOUT, {"start_hour": 2, "duration_hours": 2}))
    assert np.isnan(drop[1:3, hr]).all() and drop[3, hr] == 73
    stale = apply_fault(h, FaultScenario("HR", FaultKind.STALE, {"start_hour": 3, "duration_hours": 3}))
    assert (stale[2:5, hr] == 71).all()
    scale = apply_fault(h, FaultScenario("HR", FaultKind.SCALE, {"start_hour": 5, "factor": 2}))
    assert scale[4, hr] == 148 and scale[3, hr] == 73
    spike = apply_fault(h, FaultScenario("HR", FaultKind.SPIKE, {"start_hour": 1, "factor": 3}))
    assert spike[0, hr] == 210 and spike[1, hr] == 71


@pytest.mark.parametrize("s", [
    FaultScenario("HR", FaultKind.SCALE, {"start_hour": 1, "factor": 50}),
    FaultScenario("HR", FaultKind.SCALE, {"start_hour": 1, "factor": float("nan")}),
    FaultScenario("HR", FaultKind.SCALE, {"start_hour": 1}),
    FaultScenario("HR", FaultKind.SCALE, {"start_hour": 1, "factor": 2, "extra": 1}),
    FaultScenario("SepsisLabel", FaultKind.DROPOUT, {"start_hour": 1, "duration_hours": 1}),
    FaultScenario("ICULOS", FaultKind.DROPOUT, {"start_hour": 1, "duration_hours": 1}),
])
def test_fault_parameters_rejected(s):
    with pytest.raises(ValueError):
        apply_fault(history([80.0] * 3), s)


def test_fault_history_length_limit():
    s = FaultScenario("HR", FaultKind.DROPOUT, {"start_hour": 1, "duration_hours": 1})
    with pytest.raises(ValueError):
        apply_fault(history([80.0] * 401), s)


# ---------------------------------------------------------------- SCHEMAS
def test_predict_request_valid():
    r = PredictRequest(model_id="hgb-abc123", patient_ref="A-p000001", hour=5)
    assert r.hour == 5


@pytest.mark.parametrize("payload", [
    {"model_id": "hgb-abc", "patient_ref": "A-p000001", "hour": 5, "extra": 1},
    {"model_id": "../x", "patient_ref": "A-p000001", "hour": 5},
    {"model_id": "hgb-abc", "patient_ref": "/etc/passwd", "hour": 5},
    {"model_id": "hgb-abc", "patient_ref": "A-p000001", "hour": 0},
    {"model_id": "hgb-abc", "patient_ref": "A-p000001", "hour": 10_000},
])
def test_predict_request_rejects(payload):
    with pytest.raises(ValidationError):
        PredictRequest(**payload)


def test_stability_request_limits():
    sc = {"measurement": "HR", "kind": "scale", "params": {"start_hour": 1, "factor": 2}}
    base = {"model_id": "hgb-abc", "patient_ref": "A-p000001", "hour": 5}
    StabilityRequest(**base, scenarios=[sc])
    for bad in ([], [sc] * 65,
                [{**sc, "params": {"start_hour": 1, "factor": float("inf")}}],
                [{**sc, "kind": "explode"}]):
        with pytest.raises(ValidationError):
            StabilityRequest(**base, scenarios=bad)
    with pytest.raises(ValidationError):
        StabilityRequest(**base, scenarios=[sc], threshold=1.5)
