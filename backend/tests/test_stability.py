"""Risk Stability Engine on synthetic histories with transparent toy models (no real data)."""

import numpy as np
import pytest

from vitalx.contracts import FaultKind, FaultScenario, StabilityVerdict
from vitalx.data.ingest import COL
from vitalx.lab.stability import INSTABILITY_DELTA, assess_stability

HR = COL["HR"]


class HrModel:
    """Toy model: risk rises with the last observed HR (60 -> 0.0, 160 -> 1.0)."""

    name = "toy-hr"

    def predict_hourly(self, history):
        out, last = np.full(history.shape[0], np.nan), np.nan
        for i, v in enumerate(history[:, HR]):
            last = v if not np.isnan(v) else last
            out[i] = np.clip((last - 60) / 100, 0, 1)
        return out


class NoRiskModel:
    name = "never-scores"

    def predict_hourly(self, history):
        return np.full(history.shape[0], np.nan)


def history(hr):
    h = np.full((len(hr), 41), np.nan)
    h[:, COL["ICULOS"]] = np.arange(1, len(hr) + 1)
    h[:, HR] = hr
    return h


def scale(f, start=1):
    return FaultScenario("HR", FaultKind.SCALE, {"start_hour": start, "factor": f})


def test_stable_when_faults_barely_move_risk():
    r = assess_stability(HrModel(), history([80.0] * 8), 8, [scale(1.02)], threshold=0.5)
    assert r.verdict is StabilityVerdict.STABLE and not r.crosses_threshold
    assert r.empirical_range[1] - r.empirical_range[0] < INSTABILITY_DELTA


def test_threshold_crossing_requires_verification():
    r = assess_stability(HrModel(), history([100.0] * 8), 8, [scale(1.5)], threshold=0.5)
    assert r.baseline_risk == pytest.approx(0.4)
    assert r.crosses_threshold and r.verdict is StabilityVerdict.VERIFY
    assert r.measurement_ranking[0][0] == "HR"


def test_unavailable_risk_is_never_low():
    r = assess_stability(NoRiskModel(), history([80.0] * 5), 5, [scale(2)])
    assert r.verdict is StabilityVerdict.UNAVAILABLE
    assert np.isnan(r.baseline_risk)


def test_uses_only_history_up_to_hour():
    h = history([80.0] * 5 + [200.0] * 5)  # later hours would raise risk a lot
    r = assess_stability(HrModel(), h, 5, [scale(1.01)])
    assert r.baseline_risk == pytest.approx(0.2)


def test_dropout_making_risk_unscorable_requires_verification():
    drop = FaultScenario("HR", FaultKind.DROPOUT, {"start_hour": 1, "duration_hours": 48})
    r = assess_stability(HrModel(), history([80.0] * 5), 5, [drop])
    assert r.verdict is StabilityVerdict.VERIFY


@pytest.mark.parametrize("kwargs", [{"threshold": 1.5}, {"threshold": -0.1}])
def test_invalid_threshold(kwargs):
    with pytest.raises(ValueError):
        assess_stability(HrModel(), history([80.0] * 3), 3, [scale(2)], **kwargs)


def test_scenario_count_bounded():
    with pytest.raises(ValueError):
        assess_stability(HrModel(), history([80.0] * 3), 3, [])
    with pytest.raises(ValueError):
        assess_stability(HrModel(), history([80.0] * 3), 3, [scale(1.1)] * 65)


def test_time_budget_enforced():
    with pytest.raises(TimeoutError):
        assess_stability(HrModel(), history([80.0] * 3), 3, [scale(1.1)] * 5, time_budget_s=-1)
