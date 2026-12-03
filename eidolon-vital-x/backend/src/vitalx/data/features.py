"""The leakage boundary for model inputs.

A prediction at hour t may only see that patient's rows with ICULOS <= t, and only the
predictor columns (never SepsisLabel, patient_id or hospital). Preprocessing statistics
(imputation values, scalers) must be fitted on the training partition only.
"""

from __future__ import annotations

import numpy as np

from vitalx.data.schema import EXPECTED_COLUMNS, LABEL, TIME_COLUMN, predictor_columns

PREDICTORS: list[str] = predictor_columns(list(EXPECTED_COLUMNS))
PREDICTOR_IDX = np.array([EXPECTED_COLUMNS.index(c) for c in PREDICTORS])
TIME_IDX = EXPECTED_COLUMNS.index(TIME_COLUMN)
LABEL_IDX = EXPECTED_COLUMNS.index(LABEL)

assert LABEL not in PREDICTORS


def observed_history(patient_rows: np.ndarray, hour: float) -> np.ndarray:
    """Rows recorded at or before `hour` (ICULOS); later rows are the future and are removed."""
    return patient_rows[patient_rows[:, TIME_IDX] <= hour]


def predictor_matrix(rows: np.ndarray) -> np.ndarray:
    """Predictor columns only, in PREDICTORS order. The label column is never included."""
    return rows[:, PREDICTOR_IDX]


def label_vector(rows: np.ndarray) -> np.ndarray:
    return rows[:, LABEL_IDX]
