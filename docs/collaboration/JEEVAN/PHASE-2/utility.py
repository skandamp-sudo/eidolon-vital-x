"""PhysioNet/CinC 2019 normalized utility score and patient-level bootstrap.

Starter for: backend/src/vitalx/evidence/utility.py
Owner: Jeevan T G (@jeevan-stack). Complete the TODOs yourself.
Reference: sources/evaluate_sepsis_score.py, PhysioNet challenge-2019 v1.0.0.
"""

from __future__ import annotations

from collections.abc import Callable, Sequence

import numpy as np

DT_EARLY, DT_OPTIMAL, DT_LATE = -12, -6, 3
MAX_U_TP, MIN_U_FN, U_FP, U_TN = 1.0, -2.0, -0.05, 0.0


def patient_utility(labels: np.ndarray, predictions: np.ndarray) -> float:
    """Utility for one patient; labels and binary predictions per hour."""
    if labels.shape != predictions.shape:
        raise ValueError("labels and predictions must have the same length")
    # TODO 1: is the patient septic? If so, t_sepsis = argmax(labels) - DT_OPTIMAL
    # TODO 2: the piecewise-linear slopes and intercepts (m_1, b_1, m_2, b_2, m_3, b_3)
    #         exactly as in the official compute_prediction_utility
    # TODO 3: sum the utility over hours
    return 0.0


def normalized_utility(labels_by_patient: Sequence[np.ndarray],
                       predictions_by_patient: Sequence[np.ndarray]) -> float:
    """(observed - inaction) / (optimal - inaction)."""
    # TODO 4: observed = sum of patient_utility with the given predictions
    # TODO 5: inaction = all-zero predictions; optimal = the official best-case predictions
    #         (predict 1 from t_sepsis + DT_EARLY + 1 to t_sepsis + DT_LATE for septic patients)
    return 0.0


def bootstrap_ci(metric: Callable[[list], float], groups: list, n_boot: int = 1000,
                 seed: int = 42, alpha: float = 0.05) -> tuple[float, float, float]:
    """Resample PATIENT groups with replacement; return (point, lower, upper) percentiles."""
    rng = np.random.default_rng(seed)
    point = metric(groups)
    # TODO 6: n_boot times: idx = rng.integers(0, len(groups), len(groups)); compute the metric
    # TODO 7: return point and the alpha/2 and 1 - alpha/2 percentiles
    _ = rng
    return point, point, point
