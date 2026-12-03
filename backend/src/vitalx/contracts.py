"""Interfaces shared by the five workspaces. Implementations live in their own packages.

These are contracts only: types and Protocols with no behaviour. Changing them needs
agreement from every owner (see docs/collaboration/INTERFACE_CONTRACTS.md).

Array convention: a patient history is a float64 array of shape (hours, 41) in
schema.EXPECTED_COLUMNS order, NaN for missing, rows sorted by ICULOS. Code that produces
model inputs must go through data.features (no labels, no identifiers, no future rows).
"""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import StrEnum
from typing import Protocol, runtime_checkable

import numpy as np


# ---------------------------------------------------------------- VITAL CORE
@runtime_checkable
class RiskModel(Protocol):
    """A fitted sepsis risk model. Owned by CORE."""

    name: str

    def predict_hourly(self, history: np.ndarray) -> np.ndarray:
        """Risk in [0, 1] for each row of one patient's history.

        Element t may depend only on rows 0..t. A model that cannot score a row returns NaN,
        never 0: missing risk must not read as low risk."""
        ...


# --------------------------------------------------------------- VITAL GUARD
class IntegrityKind(StrEnum):
    MISSING = "missing"
    STALE = "stale"
    FROZEN = "frozen"
    IMPLAUSIBLE = "implausible"
    SUSPICIOUS_CHANGE = "suspicious_change"  # abrupt change between consecutive observations
    DRIFT = "drift"


class FlagOrigin(StrEnum):
    OBSERVED = "observed"  # found in the recorded data; may be genuine physiology
    SIMULATED = "simulated"  # produced by a VITAL LAB fault scenario


@dataclass(frozen=True)
class IntegrityFlag:
    """One measurement-integrity finding. Owned by GUARD. Flags annotate; they never edit data.

    A flag means "this measurement pattern deserves verification", never "the sensor is
    defective": abnormal values can be real physiology."""

    measurement: str  # a column in schema.FEATURES
    hour: float  # ICULOS of the row concerned
    kind: IntegrityKind
    detail: str
    origin: FlagOrigin = FlagOrigin.OBSERVED


class IntegrityChecker(Protocol):
    def assess(self, history: np.ndarray) -> list[IntegrityFlag]: ...


# ----------------------------------------------------------------- VITAL LAB
class FaultKind(StrEnum):
    DROPOUT = "dropout"
    STALE = "stale"
    SCALE = "scale"
    DRIFT = "drift"
    SPIKE = "spike"


@dataclass(frozen=True)
class FaultScenario:
    """A deterministic, documented perturbation of one measurement. Owned by LAB."""

    measurement: str
    kind: FaultKind
    params: dict[str, float] = field(default_factory=dict)
    rationale: str = ""  # the clinical or technical failure this models


class Fault(Protocol):
    def apply(self, history: np.ndarray, scenario: FaultScenario) -> np.ndarray:
        """Return a perturbed copy. Must be deterministic and must not modify the input."""
        ...


class StabilityVerdict(StrEnum):
    STABLE = "stable_under_tested_scenarios"
    VERIFY = "verification_recommended"
    UNAVAILABLE = "risk_unavailable"  # never to be shown as "low risk"


@dataclass(frozen=True)
class StabilityReport:
    """Empirical sensitivity of one risk estimate. NOT a confidence interval."""

    baseline_risk: float
    scenario_risks: dict[str, float]  # scenario id -> risk
    empirical_range: tuple[float, float]  # min/max over the tested scenarios only
    threshold: float
    crosses_threshold: bool
    measurement_ranking: list[tuple[str, float]]  # (measurement, max |risk change|), descending
    verdict: StabilityVerdict
