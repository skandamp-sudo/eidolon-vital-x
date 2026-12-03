"""Causal trend features for vital signs.

Starter for: backend/src/vitalx/core/trend_features.py
Owner: Jeevan T G (@jeevan-stack). Complete the TODOs yourself.
"""

from __future__ import annotations

import numpy as np

from vitalx.core.features import _last_index, _row_starts
from vitalx.data.schema import EXPECTED_COLUMNS

TREND_VITALS = ("HR", "MAP", "Resp", "O2Sat", "SBP", "Temp")
WINDOW_MINMAX = 12
DELTA_HOURS = 6

TREND_FEATURE_NAMES: list[str] = [
    f"{v}_{kind}" for v in TREND_VITALS for kind in ("min12h", "max12h", "delta6h")
]


def trend_features(values: np.ndarray, offsets: np.ndarray) -> np.ndarray:
    """(rows, len(TREND_FEATURE_NAMES)) float32. Row t uses only rows <= t of the same patient."""
    n = values.shape[0]
    starts = _row_starts(offsets)
    out = np.full((n, len(TREND_FEATURE_NAMES)), np.nan, dtype=np.float32)

    for j, v in enumerate(TREND_VITALS):
        col = values[:, EXPECTED_COLUMNS.index(v)]

        # TODO 1: min and max of observed values over rows max(t-11, patient start) .. t.
        #         Hint: loop over patients (offsets) and, inside, over rows; or use
        #         np.fmin.accumulate on each window. NaN where nothing was observed.

        # TODO 2: delta6h = last observed value at t minus last observed value at t-6.
        #         Hint: last = _last_index(~np.isnan(col), starts) gives, for every row,
        #         the row of the latest observation (-1 if none). Row t-6 must be >= starts[t].

        # TODO 3: write the three results into out[:, 3*j], out[:, 3*j+1], out[:, 3*j+2]
        _ = (col, starts, _last_index)  # remove this line once you use them

    return out
