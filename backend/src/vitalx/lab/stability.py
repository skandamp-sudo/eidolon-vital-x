"""VITAL Risk Stability Engine.

For one patient history up to hour t:
  1. baseline risk p0 from the model
  2. deterministic, bounded fault scenarios (vitalx.lab.faults) applied to the history
  3. risk recomputed under each scenario
  4. empirical range [min, max] over baseline + scenarios
  5. measurements ranked by the largest risk change their faults caused
  6. threshold crossings detected
  7. verdict: stable under tested scenarios / verification recommended / risk unavailable

The empirical range is sensitivity over the scenarios tested. It is NOT a confidence interval
and carries no coverage guarantee. An unavailable or unstable estimate never implies low risk.
"""

from __future__ import annotations

import time

import numpy as np

from vitalx.contracts import FaultScenario, RiskModel, StabilityReport, StabilityVerdict
from vitalx.data.features import observed_history
from vitalx.lab.faults import MAX_SCENARIOS, apply_fault, scenario_id

DEFAULT_TIME_BUDGET_S = 10.0
# A risk shift this large (absolute probability) marks an estimate as unstable even if it
# does not cross the threshold. Fallback only: the API passes the active model's policy value
# (vitalx.core.policy, derived on the calibration partition).
INSTABILITY_DELTA = 0.10


def _risk_at(model: RiskModel, history: np.ndarray) -> float:
    if history.shape[0] == 0:
        return float("nan")
    r = np.asarray(model.predict_hourly(history), dtype=float)
    return float(r[-1]) if r.size else float("nan")


def assess_stability(model: RiskModel, patient_rows: np.ndarray, hour: float,
                     scenarios: list[FaultScenario], threshold: float = 0.5,
                     time_budget_s: float = DEFAULT_TIME_BUDGET_S,
                     instability_delta: float = INSTABILITY_DELTA) -> StabilityReport:
    if not 0.0 <= threshold <= 1.0:
        raise ValueError("threshold must be in [0, 1]")
    if not 0.0 < instability_delta < 1.0:
        raise ValueError("instability_delta must be in (0, 1)")
    if not 1 <= len(scenarios) <= MAX_SCENARIOS:
        raise ValueError(f"between 1 and {MAX_SCENARIOS} scenarios required")
    history = observed_history(patient_rows, hour)  # never look past the assessed hour
    deadline = time.monotonic() + time_budget_s

    p0 = _risk_at(model, history)
    if not np.isfinite(p0):
        return StabilityReport(float("nan"), {}, (float("nan"), float("nan")), threshold, False,
                               [], StabilityVerdict.UNAVAILABLE)

    risks: dict[str, float] = {}
    by_measurement: dict[str, float] = {}
    for s in scenarios:
        if time.monotonic() > deadline:
            raise TimeoutError("stability assessment exceeded its time budget")
        r = _risk_at(model, apply_fault(history, s))
        sid = scenario_id(s)
        risks[sid] = r
        if np.isfinite(r):
            by_measurement[s.measurement] = max(by_measurement.get(s.measurement, 0.0),
                                                abs(r - p0))

    finite = [p0] + [r for r in risks.values() if np.isfinite(r)]
    lo, hi = float(min(finite)), float(max(finite))
    crosses = lo < threshold <= hi
    any_unscorable = len(finite) - 1 < len(risks)
    unstable = crosses or (hi - lo) >= instability_delta or any_unscorable
    ranking = sorted(by_measurement.items(), key=lambda kv: (-kv[1], kv[0]))
    return StabilityReport(
        baseline_risk=p0,
        scenario_risks=risks,
        empirical_range=(lo, hi),
        threshold=threshold,
        crosses_threshold=crosses,
        measurement_ranking=ranking,
        verdict=StabilityVerdict.VERIFY if unstable else StabilityVerdict.STABLE,
    )
