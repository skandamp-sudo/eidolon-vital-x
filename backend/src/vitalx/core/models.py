"""Baseline estimators and the calibrated RiskModel wrapper.

Preprocessing (imputation, scaling) lives inside each sklearn Pipeline, so it is fitted only on
the rows passed to fit(): the training partition. HistGradientBoosting handles NaN natively.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.impute import SimpleImputer
from sklearn.isotonic import IsotonicRegression
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline, make_pipeline
from sklearn.preprocessing import StandardScaler

from vitalx.core.config import ExperimentConfig
from vitalx.core.features import patient_features


def build_estimator(cfg: ExperimentConfig) -> Pipeline:
    p: dict[str, Any] = cfg.resolved_params()
    if cfg.model == "logistic":
        return make_pipeline(
            SimpleImputer(strategy="median", add_indicator=True, keep_empty_features=True),
            StandardScaler(),
            LogisticRegression(C=float(p["C"]), max_iter=int(p["max_iter"]),
                               class_weight=p["class_weight"], random_state=cfg.seed),
        )
    return make_pipeline(HistGradientBoostingClassifier(
        learning_rate=float(p["learning_rate"]), max_iter=int(p["max_iter"]),
        max_leaf_nodes=int(p["max_leaf_nodes"]), min_samples_leaf=int(p["min_samples_leaf"]),
        l2_regularization=float(p["l2_regularization"]), class_weight=p["class_weight"],
        early_stopping=False, random_state=cfg.seed))


class Calibrator:
    """Maps raw scores to probabilities. Fitted on the calibration partition only."""

    def __init__(self, method: str):
        if method not in ("isotonic", "sigmoid", "none"):
            raise ValueError(f"unknown calibration {method!r}")
        self.method = method
        self._iso: IsotonicRegression | None = None
        self._lr: LogisticRegression | None = None

    def fit(self, scores: np.ndarray, y: np.ndarray) -> Calibrator:
        if self.method == "isotonic":
            self._iso = IsotonicRegression(out_of_bounds="clip", y_min=0.0, y_max=1.0).fit(scores, y)
        elif self.method == "sigmoid":
            self._lr = LogisticRegression().fit(scores.reshape(-1, 1), y)
        return self

    def transform(self, scores: np.ndarray) -> np.ndarray:
        if self._iso is not None:
            return np.asarray(self._iso.predict(scores))
        if self._lr is not None:
            return np.asarray(self._lr.predict_proba(scores.reshape(-1, 1))[:, 1])
        return scores


@dataclass
class TrainedModel:
    """Satisfies vitalx.contracts.RiskModel."""

    name: str
    config: ExperimentConfig
    estimator: Pipeline
    calibrator: Calibrator | None = None

    def scores(self, features: np.ndarray) -> np.ndarray:
        return np.asarray(self.estimator.predict_proba(features)[:, 1])

    def predict_features(self, features: np.ndarray) -> np.ndarray:
        s = self.scores(features)
        return self.calibrator.transform(s) if self.calibrator else s

    def predict_hourly(self, history: np.ndarray) -> np.ndarray:
        if history.ndim != 2 or history.shape[0] == 0:
            return np.full(history.shape[0] if history.ndim else 0, np.nan)
        return self.predict_features(patient_features(history))
