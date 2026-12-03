"""Explicitly synthetic patients for demonstrations. Generated, never derived from real records.

Each case is deterministic (fixed seed) and shaped like a cohort stay: (hours, 41) in
EXPECTED_COLUMNS order. The label column is NaN: synthetic cases have no outcome.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from vitalx.data.schema import EXPECTED_COLUMNS

_C = {c: i for i, c in enumerate(EXPECTED_COLUMNS)}


@dataclass(frozen=True)
class SyntheticCase:
    ref: str
    title: str
    description: str
    hours: int
    seed: int
    deteriorate_from: int | None  # hour a gradual physiological trend begins, if any


CASES = {c.ref: c for c in (
    SyntheticCase("SYN-001", "Steady course",
                  "Generated stay with stable vitals and routine measurement gaps.", 48, 1, None),
    SyntheticCase("SYN-002", "Gradual deterioration",
                  "Generated stay: heart rate, respiration and temperature rise and blood "
                  "pressure falls from hour 20. Illustrative only, not a clinical pattern.",
                  48, 2, 20),
)}


def synthetic_rows(ref: str) -> np.ndarray:
    case = CASES[ref]
    rng = np.random.default_rng(case.seed)
    n = case.hours
    t = np.arange(1, n + 1, dtype=float)
    ramp = (np.clip(t - case.deteriorate_from, 0, None) / (n - case.deteriorate_from)
            if case.deteriorate_from else np.zeros(n))
    rows = np.full((n, len(EXPECTED_COLUMNS)), np.nan)

    def series(base: float, trend: float, noise: float) -> np.ndarray:
        return np.round(base + trend * ramp + rng.normal(0, noise, n), 1)

    rows[:, _C["HR"]] = series(82, 38, 3)
    rows[:, _C["O2Sat"]] = np.clip(series(97, -5, 0.8), 70, 100)
    rows[:, _C["SBP"]] = series(124, -32, 5)
    rows[:, _C["MAP"]] = series(84, -22, 3.5)
    rows[:, _C["DBP"]] = series(64, -16, 3)
    rows[:, _C["Resp"]] = series(16, 10, 1.5)
    temp = series(36.9, 1.8, 0.15)
    rows[:, _C["Temp"]] = np.where(t % 4 == 1, temp, np.nan)  # charted every 4 h
    for col, base, trend, every in (("Lactate", 1.2, 2.6, 12), ("WBC", 8.5, 9.0, 24),
                                    ("Creatinine", 0.9, 1.0, 24), ("Platelets", 240, -90, 24)):
        rows[:, _C[col]] = np.where(t % every == 2, series(base, trend, base * 0.04), np.nan)
    # routine measurement gaps on monitored vitals
    for col in ("HR", "O2Sat", "SBP", "MAP", "DBP", "Resp"):
        rows[rng.random(n) < 0.08, _C[col]] = np.nan
    rows[:, _C["Age"]] = 63.0
    rows[:, _C["Gender"]] = 1.0
    rows[:, _C["Unit1"]] = 1.0
    rows[:, _C["Unit2"]] = 0.0
    rows[:, _C["HospAdmTime"]] = -6.0
    rows[:, _C["ICULOS"]] = t
    return rows
