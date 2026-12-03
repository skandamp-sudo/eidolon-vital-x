"""Strict request/response schemas for the prediction, monitor and lab endpoints.

Requests reference patients already in the local dataset by ID; there is deliberately no way
to upload patient data. Unknown fields, non-finite numbers and out-of-range values are rejected.
"""

from __future__ import annotations

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

from vitalx.lab.faults import MAX_HISTORY_HOURS, MAX_SCENARIOS

PatientRef = Annotated[str, StringConstraints(pattern=r"^(?:[AB]-p\d{6}|SYN-\d{3})$")]
ModelId = Annotated[str, StringConstraints(pattern=r"^[a-z0-9][a-z0-9-]{2,63}$")]
Hour = Annotated[int, Field(ge=1, le=MAX_HISTORY_HOURS)]
Probability = Annotated[float, Field(ge=0.0, le=1.0, allow_inf_nan=False)]


class _Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True, allow_inf_nan=False)


class PredictRequest(_Strict):
    model_id: ModelId
    patient_ref: PatientRef
    hour: Hour


class PredictResponse(_Strict):
    model_id: str
    patient_ref: str
    hour: int
    risk: Probability | None  # None = unavailable, which must never be read as low risk
    calibrated: bool
    disclaimer: str = "Research prototype. Not a clinically validated diagnostic system."


class FaultScenarioIn(_Strict):
    measurement: Annotated[str, StringConstraints(pattern=r"^[A-Za-z_0-9]{2,20}$")]
    kind: Literal["dropout", "stale", "scale", "drift", "spike"]
    params: Annotated[dict[Annotated[str, StringConstraints(max_length=32)],
                           Annotated[float, Field(allow_inf_nan=False)]],
                      Field(max_length=4)]


class StabilityRequest(_Strict):
    model_id: ModelId
    patient_ref: PatientRef
    hour: Hour
    scenarios: Annotated[list[FaultScenarioIn], Field(min_length=1, max_length=MAX_SCENARIOS)]
    threshold: Probability | None = None  # None: the active model's policy threshold


class PerturbRequest(_Strict):
    model_id: ModelId
    patient_ref: PatientRef
    hour: Hour
    scenario: FaultScenarioIn
