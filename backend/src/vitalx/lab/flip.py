"""Finite two-sided search for observed alert crossings. No monotonicity assumption."""

from __future__ import annotations

import itertools
import math
from collections.abc import Callable
from time import monotonic

import numpy as np

from vitalx.core.models import TrainedModel
from vitalx.data.schema import EXPECTED_COLUMNS
from vitalx.guard.research import SCHEMA
from vitalx.lab.physical import SCALE, UNITS, Intervention, T, transform


def search(
    score: Callable[[float], float],
    threshold: float,
    radius: float,
    budget: int,
    timeout: float = 5.0,
) -> dict:
    if (
        not 0 < threshold < 1
        or not math.isfinite(radius)
        or radius <= 0
        or not 5 <= budget <= 65
        or not 0 < timeout <= 10
    ):
        raise ValueError("invalid search settings")
    started = monotonic()
    points: dict[float, float] = {}

    def evaluate(delta: float) -> None:
        if monotonic() - started >= timeout:
            raise TimeoutError("flip search exceeded its time budget")
        p = float(score(delta))
        if monotonic() - started >= timeout:
            raise TimeoutError("flip search exceeded its time budget")
        if not math.isfinite(p) or not 0 <= p <= 1:
            raise ValueError("unavailable probability")
        points[delta] = p

    evaluate(0.0)
    spans = min(8, (budget - 1) // 2)
    for i in range(1, spans + 1):
        for sign in (-1, 1):
            evaluate(sign * radius * i / spans)
    while len(points) < budget:
        ordered = sorted(points)
        intervals = [(a, b) for a, b in itertools.pairwise(ordered) if a < (a + b) / 2 < b]
        if not intervals:
            break
        # Breadth-first refinement of detected boundaries. If none, fill the widest gap.
        a, b = min(
            intervals,
            key=lambda ab: (
                (points[ab[0]] >= threshold) == (points[ab[1]] >= threshold),
                -(ab[1] - ab[0]),
                min(abs(ab[0]), abs(ab[1])),
                ab[0],
            ),
        )
        evaluate((a + b) / 2)
    ordered = sorted(points)
    gaps = [[a, b] for a, b in itertools.pairwise(ordered)]
    original = points[0.0] >= threshold
    flips = [d for d in ordered if (points[d] >= threshold) != original]
    best = min(flips, key=lambda d: (abs(d), d)) if flips else None
    return {
        "baseline": points[0.0],
        "threshold": threshold,
        "original_alert": original,
        "result": "Observed alert flip"
        if flips
        else "No flip observed within tested range and resolution.",
        "delta": best,
        "magnitude": abs(best) if best is not None else None,
        "direction": None if best is None else ("increase" if best > 0 else "decrease"),
        "resulting_prediction": points[best] if best is not None else None,
        "changed_alert": None if best is None else not original,
        "range": [-radius, radius],
        "max_gap": max(b - a for a, b in gaps),
        "unresolved_intervals": gaps,
        "evaluated_points": [[d, points[d]] for d in ordered],
        "evaluations": len(points),
        "budget": budget,
        "runtime_ms": (monotonic() - started) * 1000,
        "limitation": "Unevaluated intervals may contain smaller or disconnected crossings.",
    }


def assess(
    model: TrainedModel,
    history: np.ndarray,
    threshold: float,
    channel: str,
    radius: float,
    window: int = 6,
    budget: int = 33,
) -> dict:
    if (
        channel not in SCALE
        or not 0 < radius <= 10 * SCALE[channel]
        or not 1 <= window <= 48
        or not len(history)
        or len(history) > 400
    ):
        raise ValueError("unsupported channel, range, window or history length")
    selected = (history[:, T] >= history[-1, T] - window + 1) & np.isfinite(
        history[:, EXPECTED_COLUMNS.index(channel)]
    )
    if not np.any(selected):
        raise ValueError("no observed measurements in the requested window")

    def score(delta: float) -> float:
        altered = transform(history, Intervention("flip", "bias", ((channel, delta),)), window)
        return float(model.predict_hourly(altered)[-1])

    return dict(
        **search(score, threshold, radius, budget),
        model_id=model.name,
        channel=channel,
        unit=UNITS[channel],
        window_hours=window,
        affected_hours=history[selected, T].tolist(),
        reference=SCHEMA,
        device_accuracy_reference=None,
    )
