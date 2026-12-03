"""Starter for: backend/tests/qa/test_fault_simulation.py (Namratha G R). Complete the TODOs."""

import numpy as np
import pytest

from vitalx.contracts import FaultKind, FaultScenario
from vitalx.data.schema import EXPECTED_COLUMNS
from vitalx.lab.faults import PARAM_BOUNDS, apply_fault

HR = EXPECTED_COLUMNS.index("HR")
T = EXPECTED_COLUMNS.index("ICULOS")


def history(hours=10, hr=80.0):
    h = np.full((hours, 41), np.nan)
    h[:, T] = np.arange(1, hours + 1)
    h[:, HR] = hr
    return h


def test_deterministic():
    s = FaultScenario("HR", FaultKind.SCALE, {"start_hour": 2, "factor": 1.5})
    h = history()
    assert np.array_equal(apply_fault(h, s), apply_fault(h, s), equal_nan=True)


@pytest.mark.parametrize("kind", list(PARAM_BOUNDS))
def test_bounds_accepted_at_limits(kind):
    lows = {k: lo for k, (lo, hi) in PARAM_BOUNDS[kind].items()}
    apply_fault(history(), FaultScenario("HR", kind, lows))
    # TODO 1: also test all params at their max


# TODO 2: input array unchanged after apply_fault
# TODO 3: only the HR column changes
# TODO 4: hand-checked examples for dropout, stale, scale, drift, spike
# TODO 5: just-outside-bound values rejected (ValueError) for every kind and param
# TODO 6: missing params, extra params, nan, inf rejected
# TODO 7: measurement "SepsisLabel", "ICULOS", "Age", "NotReal" rejected
# TODO 8: 401-hour history rejected
# TODO 9: GuardEngine flags on real-looking histories are all origin == "observed"
#         and never say "defective", "broken" or "faulty sensor"
