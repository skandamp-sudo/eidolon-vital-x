"""GUARD research rules v1, evaluated on the current observed prefix only."""

from __future__ import annotations

from dataclasses import asdict, dataclass

import numpy as np

from vitalx.data.schema import EXPECTED_COLUMNS, VITALS
from vitalx.guard.engine import GuardEngine

VERSION = "guard-research-v1"
CDC = "https://www.cdc.gov/winter-weather/prevention/index.html"
SCHEMA = "https://physionet.org/content/challenge-2019/1.0.0/"
MAP_REFERENCE = "https://www.ncbi.nlm.nih.gov/books/NBK538226/"


@dataclass(frozen=True)
class Concern:
    channel: str
    hour: float
    kind: str
    severity: str
    detail: str
    source: str


def assess(
    history: np.ndarray,
    *,
    shared_bp_observation: bool = False,
    map_tolerance: float | None = None,
    jump_rates: dict[str, float] | None = None,
    drift_rates: dict[str, float] | None = None,
) -> list[dict]:
    if history.ndim != 2 or history.shape[1] != len(EXPECTED_COLUMNS) or not len(history):
        raise ValueError("expected a nonempty observation history")
    times = history[:, EXPECTED_COLUMNS.index("ICULOS")]
    if not np.isfinite(times).all() or np.any(np.diff(times) <= 0):
        raise ValueError("expected ordered finite hours")
    t = float(times[-1])
    last = history[-1]
    findings = []

    def add(channel: str, kind: str, severity: str, detail: str, source: str) -> None:
        findings.append(Concern(channel, t, kind, severity, detail, source))

    for f in GuardEngine().assess(history):
        if f.hour == t:
            add(f.measurement, f.kind.value, "review", f.detail, "legacy structural heuristic v1")
    for channel in VITALS:
        value = last[EXPECTED_COLUMNS.index(channel)]
        if np.isinf(value):
            add(channel, "structural", "invalid", "Non-finite recorded measurement.", SCHEMA)
    temp = last[EXPECTED_COLUMNS.index("Temp")]
    if np.isfinite(temp) and temp < 35:
        add(
            "Temp",
            "clinical",
            "concerning",
            "Low recorded temperature. Verify site and context. Hypothermia is possible.",
            CDC,
        )
    spo2 = last[EXPECTED_COLUMNS.index("O2Sat")]
    if np.isfinite(spo2) and not 0 <= spo2 <= 100:
        add("O2Sat", "physical", "invalid", "Outside the 0–100 percent saturation scale.", SCHEMA)
    for kind, rates in [("temporal_jump", jump_rates or {}), ("temporal_drift", drift_rates or {})]:
        for name, limit in rates.items():
            if name not in VITALS or not np.isfinite(limit) or limit <= 0:
                raise ValueError("invalid experimental rate configuration")
            col = history[:, EXPECTED_COLUMNS.index(name)]
            ix = np.flatnonzero(np.isfinite(col))[-(2 if kind == "temporal_jump" else 6) :]
            if len(ix) != (2 if kind == "temporal_jump" else 6) or ix[-1] != len(col) - 1:
                continue
            rate = (col[ix[-1]] - col[ix[0]]) / (times[ix[-1]] - times[ix[0]])
            if kind == "temporal_drift":
                rate = np.polyfit(times[ix] - t, col[ix], 1)[0]
            if abs(rate) > limit:
                add(
                    name,
                    kind,
                    "review",
                    f"Observed slope {rate:+.3g} units/hour exceeds experimental limit {limit:g}.",
                    VERSION,
                )
    if map_tolerance is not None and (not np.isfinite(map_tolerance) or map_tolerance <= 0):
        raise ValueError("invalid experimental MAP tolerance")
    if shared_bp_observation and map_tolerance is not None:
        sbp, dbp, measured = (last[EXPECTED_COLUMNS.index(m)] for m in ("SBP", "DBP", "MAP"))
        if np.isfinite([sbp, dbp, measured]).all():
            residual = measured - (dbp + (sbp - dbp) / 3)
            if abs(residual) > map_tolerance:
                add(
                    "MAP",
                    "cross_channel",
                    "review",
                    f"MAP differs from the same-observation approximation by {residual:+.2f} mmHg.",
                    MAP_REFERENCE,
                )
    return [asdict(f) for f in findings]
