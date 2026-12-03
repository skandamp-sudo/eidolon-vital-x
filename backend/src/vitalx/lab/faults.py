"""VITAL LAB: deterministic, bounded sensor-failure simulation.

Each fault returns a perturbed COPY of a patient history; the input is never modified.
Parameters are validated against hard bounds so simulations stay plausible and cheap.
Results are simulated scenarios, never observations: anything derived from them must be
labelled FlagOrigin.SIMULATED.

Fault kinds (one measurement, from `start_hour` ICULOS onward):
  dropout  readings lost for `duration_hours`
  stale    the last value before start is repeated for `duration_hours` (stuck sensor)
  scale    readings multiplied by `factor` (unit or calibration error)
  drift    readings offset by `rate_per_hour` * hours since start (slow sensor drift)
  spike    a single reading at start multiplied by `factor` (transient artefact)
"""

from __future__ import annotations

import math

import numpy as np

from vitalx.contracts import FaultKind, FaultScenario
from vitalx.data.schema import EXPECTED_COLUMNS, LABS, TIME_COLUMN, VITALS

MAX_SCENARIOS = 64
MAX_HISTORY_HOURS = 400
SIMULATABLE = frozenset(VITALS + LABS)

# kind -> {param: (min, max)}; every listed param is required, no others accepted
PARAM_BOUNDS: dict[FaultKind, dict[str, tuple[float, float]]] = {
    FaultKind.DROPOUT: {"start_hour": (1, MAX_HISTORY_HOURS), "duration_hours": (1, 48)},
    FaultKind.STALE: {"start_hour": (1, MAX_HISTORY_HOURS), "duration_hours": (1, 48)},
    FaultKind.SCALE: {"start_hour": (1, MAX_HISTORY_HOURS), "factor": (0.2, 5.0)},
    FaultKind.DRIFT: {"start_hour": (1, MAX_HISTORY_HOURS), "rate_per_hour": (-20.0, 20.0)},
    FaultKind.SPIKE: {"start_hour": (1, MAX_HISTORY_HOURS), "factor": (0.2, 5.0)},
}

_T = EXPECTED_COLUMNS.index(TIME_COLUMN)


def validate(s: FaultScenario) -> None:
    if s.measurement not in SIMULATABLE:
        raise ValueError(f"cannot simulate faults on {s.measurement!r}")
    bounds = PARAM_BOUNDS[FaultKind(s.kind)]
    if set(s.params) != set(bounds):
        raise ValueError(f"{s.kind} requires exactly {sorted(bounds)}")
    for k, v in s.params.items():
        lo, hi = bounds[k]
        if not (isinstance(v, int | float) and math.isfinite(v) and lo <= v <= hi):
            raise ValueError(f"{k}={v!r} outside [{lo}, {hi}]")


def apply_fault(history: np.ndarray, s: FaultScenario) -> np.ndarray:
    validate(s)
    if history.ndim != 2 or history.shape[1] != len(EXPECTED_COLUMNS):
        raise ValueError("history must have shape (hours, 41)")
    if history.shape[0] > MAX_HISTORY_HOURS:
        raise ValueError(f"history longer than {MAX_HISTORY_HOURS} hours")
    out = history.copy()
    t = out[:, _T]
    c = EXPECTED_COLUMNS.index(s.measurement)
    p = s.params
    start = p["start_hour"]
    kind = FaultKind(s.kind)
    if kind in (FaultKind.DROPOUT, FaultKind.STALE):
        window = (t >= start) & (t < start + p["duration_hours"])
        if kind is FaultKind.DROPOUT:
            out[window, c] = np.nan
        else:
            before = np.flatnonzero((t < start) & ~np.isnan(out[:, c]))
            if before.size:
                observed = window & ~np.isnan(out[:, c])
                out[observed, c] = out[before[-1], c]
    elif kind is FaultKind.SCALE:
        out[t >= start, c] *= p["factor"]
    elif kind is FaultKind.DRIFT:
        m = t >= start
        out[m, c] += p["rate_per_hour"] * (t[m] - start)
    elif kind is FaultKind.SPIKE:
        out[t == start, c] *= p["factor"]
    return out


def scenario_id(s: FaultScenario) -> str:
    params = ",".join(f"{k}={s.params[k]:g}" for k in sorted(s.params))
    return f"{s.measurement}:{s.kind}({params})"
