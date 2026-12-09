"""Experimental physical-unit interventions. Magnitudes are design points, not device tolerances."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from vitalx.data.schema import EXPECTED_COLUMNS
from vitalx.lab.faults import MAX_HISTORY_HOURS

VERSION = "physical-v1"
UNITS = {
    "HR": "bpm",
    "O2Sat": "percentage points",
    "Temp": "°C",
    "SBP": "mmHg",
    "DBP": "mmHg",
    "MAP": "mmHg",
    "Resp": "breaths/min",
    "Lactate": "mg/dL",
}
SCALE = {"HR": 3.0, "O2Sat": 2.0, "Temp": 0.5, "SBP": 5.0, "MAP": 5.0, "Resp": 2.0}
T = EXPECTED_COLUMNS.index("ICULOS")


@dataclass(frozen=True)
class Intervention:
    name: str
    kind: str
    shifts: tuple[tuple[str, float], ...]
    provenance: str = "Illustrative engineering intervention in dataset units"


def physical_panel() -> list[Intervention]:
    out = []
    for ch, size in SCALE.items():
        for direction in (-1, 1):
            out.append(
                Intervention(f"{ch} bias {direction * size:+g}", "bias", ((ch, direction * size),))
            )
        for kind in ("drift", "dropout", "stale"):
            out.append(Intervention(f"{ch} {kind}", kind, ((ch, size),)))
    return [
        *out,
        Intervention(
            "Shared BP offset",
            "bias",
            (("SBP", 5), ("MAP", 5), ("DBP", 5)),
            "Hypothetical common-source pressure acquisition",
        ),
        Intervention(
            "Shared oximetry bias",
            "bias",
            (("HR", 3), ("O2Sat", -2)),
            "Hypothetical pulse-derived heart rate and saturation from one probe",
        ),
        Intervention(
            "Lactate unit transcription",
            "unit",
            (("Lactate", 0.111),),
            "mg/dL converted to mmol/L, numeric value transmitted as mg/dL (Labcorp)",
        ),
        Intervention(
            "Temperature transcription",
            "bias",
            (("Temp", 10),),
            "Gross additive transcription error in °C; no assumed prevalence",
        ),
    ]


def transform(history: np.ndarray, item: Intervention, window: int = 6) -> np.ndarray:
    if (
        history.ndim != 2
        or history.shape[1] != len(EXPECTED_COLUMNS)
        or not 1 <= len(history) <= MAX_HISTORY_HOURS
        or not 1 <= window <= 48
    ):
        raise ValueError("invalid bounded history or window")
    times = history[:, T]
    if not np.isfinite(times).all() or np.any(np.diff(times) <= 0):
        raise ValueError("invalid observation times")
    start = times[-1] - window + 1
    selected = times >= start
    out = history.copy()
    for channel, size in item.shifts:
        if channel not in UNITS or not np.isfinite(size):
            raise ValueError("unknown channel or invalid magnitude")
        col = out[:, EXPECTED_COLUMNS.index(channel)]
        valid = selected & np.isfinite(col)
        if item.kind == "bias":
            col[valid] += size
        elif item.kind == "drift":
            col[valid] += size * (times[valid] - start) / max(1, window - 1)
        elif item.kind == "unit":
            col[valid] *= size
        elif item.kind == "dropout":
            col[valid] = np.nan
        elif item.kind == "stale":
            prior = np.flatnonzero(~selected & np.isfinite(col))
            if len(prior):
                col[valid] = col[prior[-1]]
        else:
            raise ValueError("unrecognized intervention")
    return out
