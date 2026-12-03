"""PhysioNet 2019 utility and whole-patient uncertainty. Equilibrium implementation."""

from collections.abc import Callable, Sequence
from typing import Any

import numpy as np


def utility_totals(labels, alerts) -> np.ndarray:
    y, p = np.asarray(labels), np.asarray(alerts)
    if (
        y.ndim != 1
        or not y.size
        or y.shape != p.shape
        or not np.isin(y, [0, 1]).all()
        or not np.isin(p, [0, 1]).all()
    ):
        raise ValueError("expected equal nonempty binary patient vectors")
    positive = np.flatnonzero(y)
    if not len(positive):
        return np.array([-0.05 * p.sum(), 0.0, 0.0])
    # Relative to first positive label, six hours before the challenge onset.
    t = np.arange(len(y)) - positive[0]
    active = np.where(t <= 0, np.maximum(1 + t / 6, -0.05), np.maximum(1 - t / 9, 0))
    inactive = np.where((0 < t) & (t <= 9), -2 * t / 9, 0.0)
    best = (t >= -6) & (t <= 9)
    return np.array(
        [
            np.where(p, active, inactive).sum(),
            np.where(best, active, inactive).sum(),
            inactive.sum(),
        ]
    )


def patient_utility(labels, alerts) -> float:
    return float(utility_totals(labels, alerts)[0])


def normalized_utility(ys, alerts) -> float | None:
    totals = [utility_totals(y, p) for y, p in zip(ys, alerts, strict=True)]
    if not totals:
        return None
    observed, best, inactive = np.sum(totals, axis=0)
    return float((observed - inactive) / (best - inactive)) if best != inactive else None


def bootstrap_ci(metric: Callable, groups: Sequence[Any], n_boot=1000, seed=42, alpha=0.05):
    """Generic percentile interval. Each sampled item is one complete patient."""
    if not groups or n_boot < 1 or not 0 < alpha < 1:
        raise ValueError("invalid bootstrap input")
    rng = np.random.default_rng(seed)
    values = []
    for _ in range(n_boot):
        draw = rng.integers(len(groups), size=len(groups))
        value = metric([groups[i] for i in draw])
        if value is not None and np.isfinite(value):
            values.append(value)
    limits = np.quantile(values, [alpha / 2, 1 - alpha / 2]) if values else (None, None)
    return metric(groups), *limits
