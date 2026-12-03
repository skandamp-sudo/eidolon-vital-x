"""Check that a per-hour function never looks into the future.

`fn(history) -> array` must return one output row per input row, where output t depends
only on input rows 0..t. `assert_causal` rewrites every row after t with junk and checks
that outputs 0..t do not change. Use it in tests for feature builders and RiskModels.
"""

from __future__ import annotations

from collections.abc import Callable

import numpy as np

from vitalx.data.features import TIME_IDX


def assert_causal(fn: Callable[[np.ndarray], np.ndarray], history: np.ndarray,
                  seed: int = 0) -> None:
    rng = np.random.default_rng(seed)
    base = np.asarray(fn(history.copy()))
    if base.shape[0] != history.shape[0]:
        raise AssertionError("fn must return one output per input row")
    for t in range(history.shape[0] - 1):
        poisoned = history.copy()
        future = poisoned[t + 1:]
        junk = rng.normal(1e3, 1e3, size=future.shape)
        junk[rng.random(future.shape) < 0.3] = np.nan
        junk[:, TIME_IDX] = future[:, TIME_IDX]  # keep the clock; change everything measured
        poisoned[t + 1:] = junk
        out = np.asarray(fn(poisoned))
        if not np.array_equal(out[: t + 1], base[: t + 1], equal_nan=True):
            raise AssertionError(f"output at or before row {t} changed when later rows changed")
