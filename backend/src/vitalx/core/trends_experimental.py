"""Experimental trends v1. No frozen model imports this module."""

import numpy as np

from vitalx.data.schema import EXPECTED_COLUMNS

CHANNELS = ("HR", "MAP", "Resp", "O2Sat", "SBP", "Temp")


def transform(history: np.ndarray) -> np.ndarray:
    """Per stay, last 12 clock hours min/max and slope, plus last-value change over 6 hours."""
    if history.ndim != 2 or history.shape[1] != len(EXPECTED_COLUMNS):
        raise ValueError("invalid history shape")
    times = history[:, EXPECTED_COLUMNS.index("ICULOS")]
    if not np.isfinite(times).all() or np.any(np.diff(times) <= 0):
        raise ValueError("invalid observation times")
    out = np.full((len(times), len(CHANNELS), 4), np.nan)
    for j, name in enumerate(CHANNELS):
        x = history[:, EXPECTED_COLUMNS.index(name)]
        for i, t in enumerate(times):
            past = np.flatnonzero(np.isfinite(x[: i + 1]))
            win = past[times[past] > t - 12]
            if len(win):
                out[i, j, :2] = [x[win].min(), x[win].max()]
            if len(win) > 1:
                out[i, j, 2] = np.polyfit(times[win] - t, x[win], 1)[0]
            prior = past[times[past] <= t - 6]
            if len(prior):
                out[i, j, 3] = x[past[-1]] - x[prior[-1]]
    return out
