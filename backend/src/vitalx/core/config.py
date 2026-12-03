"""Deterministic experiment configuration. The config hash identifies a model's recipe."""

from __future__ import annotations

import hashlib
import json
from dataclasses import asdict, dataclass, field
from typing import Literal

ModelKind = Literal["logistic", "hgb"]

DEFAULT_PARAMS: dict[str, dict[str, float | int | str]] = {
    # Fixed, conservative settings. No large hyperparameter search (CPU budget).
    "logistic": {"C": 1.0, "max_iter": 500, "class_weight": "balanced"},
    "hgb": {"learning_rate": 0.1, "max_iter": 200, "max_leaf_nodes": 31,
            "min_samples_leaf": 100, "l2_regularization": 1.0, "class_weight": "balanced"},
}


@dataclass(frozen=True)
class ExperimentConfig:
    model: ModelKind
    seed: int = 42
    feature_version: str = "causal-v1"
    params: dict[str, float | int | str] = field(default_factory=dict)
    cv_folds: int = 3  # patient-grouped CV inside the train partition, for model selection
    calibration: Literal["isotonic", "sigmoid", "none"] = "isotonic"
    train_patient_fraction: float = 1.0  # < 1 only for smoke tests; deterministic by seed

    def __post_init__(self) -> None:
        if self.model not in DEFAULT_PARAMS:
            raise ValueError(f"unknown model {self.model!r}")
        if not 0 < self.train_patient_fraction <= 1:
            raise ValueError("train_patient_fraction must be in (0, 1]")
        if not 2 <= self.cv_folds <= 10:
            raise ValueError("cv_folds must be in [2, 10]")
        unknown = set(self.params) - set(DEFAULT_PARAMS[self.model])
        if unknown:
            raise ValueError(f"unknown params for {self.model}: {sorted(unknown)}")

    def resolved_params(self) -> dict[str, float | int | str]:
        return DEFAULT_PARAMS[self.model] | self.params

    def to_json(self) -> str:
        d = asdict(self) | {"params": self.resolved_params()}
        return json.dumps(d, sort_keys=True)

    def config_hash(self) -> str:
        return hashlib.sha256(self.to_json().encode()).hexdigest()[:16]
