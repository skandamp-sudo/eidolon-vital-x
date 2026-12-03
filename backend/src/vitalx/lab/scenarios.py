"""Default VITAL LAB scenario panel: concrete fault scenarios for an assessed hour.

Each template models a common monitoring failure mode. Magnitudes are engineering choices
for demonstration and sensitivity analysis; they are not clinically validated, and each one
is listed with its rationale so it can be reviewed and replaced.
"""

from __future__ import annotations

from vitalx.contracts import FaultKind, FaultScenario
from vitalx.lab.faults import validate

PANEL_MEASUREMENTS = ("HR", "O2Sat", "SBP", "MAP", "Resp", "Temp")
WINDOW_HOURS = 6
# plausible slow drift per hour in each measurement's own unit
DRIFT_RATE = {"HR": 2.0, "O2Sat": -0.5, "SBP": -2.0, "MAP": -1.5, "Resp": 0.5, "Temp": 0.1}

TEMPLATES: tuple[tuple[str, FaultKind, str], ...] = (
    ("dropout", FaultKind.DROPOUT, "probe or lead disconnected for the last 6 h"),
    ("stale", FaultKind.STALE, "monitor value not refreshed for the last 6 h"),
    ("under-read", FaultKind.SCALE, "reads 15% low for the last 6 h (miscalibration)"),
    ("over-read", FaultKind.SCALE, "reads 15% high for the last 6 h (miscalibration)"),
    ("drift", FaultKind.DRIFT, "slow additive drift over the last 6 h"),
    ("spike", FaultKind.SPIKE, "single 50% artefact at the assessed hour"),
)


def default_panel(hour: int) -> list[FaultScenario]:
    """Concrete scenarios for faults ending at `hour`, each with its rationale."""
    start = float(max(1, hour - WINDOW_HOURS + 1))
    out = []
    for m in PANEL_MEASUREMENTS:
        for name, kind, why in TEMPLATES:
            params: dict[str, float] = {"start_hour": start}
            if kind in (FaultKind.DROPOUT, FaultKind.STALE):
                params["duration_hours"] = float(WINDOW_HOURS)
            elif kind is FaultKind.SCALE:
                params["factor"] = 0.85 if name == "under-read" else 1.15
            elif kind is FaultKind.DRIFT:
                params["rate_per_hour"] = DRIFT_RATE[m]
            else:  # spike
                params = {"start_hour": float(hour), "factor": 1.5}
            s = FaultScenario(m, kind, params, rationale=why)
            validate(s)
            out.append(s)
    return out
