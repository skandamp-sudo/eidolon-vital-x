"""VITAL GUARD: configurable measurement-integrity detection primitives.

Each primitive looks only at the history it is given (rows <= the current hour), annotates
with IntegrityFlag, and never changes data. A flag says "verify this measurement pattern";
it never asserts that a sensor is defective, because abnormal values can be real physiology.

Threshold dictionaries are configuration. Defaults cover only generic structural checks
(missing, stale, frozen). Clinical thresholds (plausible ranges, abrupt-change and drift
limits) must be supplied with cited sources; plausible ranges come from vitalx.guard.ranges.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from itertools import pairwise

import numpy as np

from vitalx.contracts import FlagOrigin, IntegrityFlag, IntegrityKind
from vitalx.data.schema import EXPECTED_COLUMNS, LABS, TIME_COLUMN, VITALS

_IDX = {c: i for i, c in enumerate(EXPECTED_COLUMNS)}
_T = _IDX[TIME_COLUMN]


@dataclass(frozen=True)
class GuardConfig:
    # MISSING: flag rows where these measurements are absent
    missing_measurements: tuple[str, ...] = VITALS[:7]  # EtCO2 is rarely recorded at all
    # STALE: hours since the last observation beyond which a carried value is stale
    max_age_hours: dict[str, float] = field(
        default_factory=lambda: {**{v: 4.0 for v in VITALS}, **{lab: 48.0 for lab in LABS}})
    # FROZEN: this many consecutive identical observations
    frozen_run: int = 5
    frozen_measurements: tuple[str, ...] = VITALS
    # IMPLAUSIBLE: measurement -> (low, high); empty until vitalx.guard.ranges supplies sources
    plausible_ranges: dict[str, tuple[float, float]] = field(default_factory=dict)
    # SUSPICIOUS_CHANGE: max absolute change between consecutive observations
    abrupt_change: dict[str, float] = field(default_factory=dict)
    # DRIFT: max |least-squares slope| (units per hour) over the last drift_window observations
    drift_slope: dict[str, float] = field(default_factory=dict)
    drift_window: int = 6

    def __post_init__(self) -> None:
        names = set(VITALS + LABS)
        for d in (self.max_age_hours, self.plausible_ranges, self.abrupt_change, self.drift_slope):
            if set(d) - names:
                raise ValueError(f"unknown measurements: {sorted(set(d) - names)}")
        for lo, hi in self.plausible_ranges.values():
            if not (math.isfinite(lo) and math.isfinite(hi) and lo < hi):
                raise ValueError("plausible range must be finite with low < high")
        for v in (*self.max_age_hours.values(), *self.abrupt_change.values(),
                  *self.drift_slope.values()):
            if not (math.isfinite(v) and v > 0):
                raise ValueError("thresholds must be finite and positive")
        if not 2 <= self.frozen_run <= 48 or not 3 <= self.drift_window <= 48:
            raise ValueError("frozen_run in [2, 48], drift_window in [3, 48]")


def _flag(m: str, hour: float, kind: IntegrityKind, detail: str) -> IntegrityFlag:
    return IntegrityFlag(m, float(hour), kind, detail, FlagOrigin.OBSERVED)


def detect_missing(h: np.ndarray, cfg: GuardConfig) -> list[IntegrityFlag]:
    return [_flag(m, h[r, _T], IntegrityKind.MISSING, "not measured this hour")
            for m in cfg.missing_measurements for r in np.flatnonzero(np.isnan(h[:, _IDX[m]]))]


def detect_stale(h: np.ndarray, cfg: GuardConfig) -> list[IntegrityFlag]:
    out = []
    t = h[:, _T]
    for m, max_age in cfg.max_age_hours.items():
        obs = np.flatnonzero(~np.isnan(h[:, _IDX[m]]))
        if obs.size == 0:
            continue
        last = obs[-1]
        age = t[-1] - t[last]
        if age > max_age:
            out.append(_flag(m, t[-1], IntegrityKind.STALE,
                             f"last observed {age:g} h ago (limit {max_age:g} h)"))
    return out


def detect_frozen(h: np.ndarray, cfg: GuardConfig) -> list[IntegrityFlag]:
    out = []
    for m in cfg.frozen_measurements:
        col = h[:, _IDX[m]]
        obs = np.flatnonzero(~np.isnan(col))
        run = 1
        for a, b in pairwise(obs):
            run = run + 1 if col[b] == col[a] else 1
            if run == cfg.frozen_run:
                out.append(_flag(m, h[b, _T], IntegrityKind.FROZEN,
                                 f"{run} identical consecutive observations ({col[b]:g})"))
    return out


def detect_implausible(h: np.ndarray, cfg: GuardConfig) -> list[IntegrityFlag]:
    out = []
    for m, (lo, hi) in cfg.plausible_ranges.items():
        col = h[:, _IDX[m]]
        for r in np.flatnonzero((col < lo) | (col > hi)):
            out.append(_flag(m, h[r, _T], IntegrityKind.IMPLAUSIBLE,
                             f"{col[r]:g} outside configured range [{lo:g}, {hi:g}]"))
    return out


def detect_abrupt(h: np.ndarray, cfg: GuardConfig) -> list[IntegrityFlag]:
    out = []
    for m, limit in cfg.abrupt_change.items():
        col = h[:, _IDX[m]]
        obs = np.flatnonzero(~np.isnan(col))
        for a, b in pairwise(obs):
            if abs(col[b] - col[a]) > limit:
                out.append(_flag(m, h[b, _T], IntegrityKind.SUSPICIOUS_CHANGE,
                                 f"changed {col[b] - col[a]:+g} since previous observation"))
    return out


def detect_drift(h: np.ndarray, cfg: GuardConfig) -> list[IntegrityFlag]:
    out = []
    for m, limit in cfg.drift_slope.items():
        col = h[:, _IDX[m]]
        obs = np.flatnonzero(~np.isnan(col))[-cfg.drift_window:]
        if obs.size < cfg.drift_window:
            continue
        slope = float(np.polyfit(h[obs, _T], col[obs], 1)[0])
        if abs(slope) > limit:
            out.append(_flag(m, h[obs[-1], _T], IntegrityKind.DRIFT,
                             f"trend {slope:+.3g}/h over last {obs.size} observations"))
    return out


DETECTORS = (detect_missing, detect_stale, detect_frozen, detect_implausible, detect_abrupt,
             detect_drift)


class GuardEngine:
    """Satisfies vitalx.contracts.IntegrityChecker."""

    def __init__(self, config: GuardConfig | None = None):
        self.config = config or GuardConfig()

    def assess(self, history: np.ndarray) -> list[IntegrityFlag]:
        if history.ndim != 2 or history.shape[1] != len(EXPECTED_COLUMNS):
            raise ValueError("history must have shape (hours, 41)")
        flags: list[IntegrityFlag] = []
        for detect in DETECTORS:
            flags.extend(detect(history, self.config))
        return flags
