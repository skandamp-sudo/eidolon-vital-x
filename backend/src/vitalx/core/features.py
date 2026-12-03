"""Causal per-hour features, vectorized over a whole cohort.

Every feature at row t uses rows <= t of the same patient only:
  * last observed value (forward fill; never interpolated from later values)
  * hours since that observation (NaN if never observed)
  * for vital signs, the mean of observed values over the last 6 rows
  * static/admin columns as recorded (Age, Gender, Unit1, Unit2, HospAdmTime, ICULOS)
Labels, identifiers and hospital are never inputs. Missing stays NaN; imputation happens in the
model pipeline and is fitted on training rows only.
"""

from __future__ import annotations

import numpy as np

from vitalx.data.schema import DEMOGRAPHICS, EXPECTED_COLUMNS, LABS, TIME_COLUMN, VITALS

FEATURE_VERSION = "causal-v1"
WINDOW = 6
MEASUREMENTS = VITALS + LABS
_IDX = {c: i for i, c in enumerate(EXPECTED_COLUMNS)}

FEATURE_NAMES: list[str] = (
    [f"{m}_last" for m in MEASUREMENTS]
    + [f"{m}_hours_since" for m in MEASUREMENTS]
    + [f"{m}_mean{WINDOW}h" for m in VITALS]
    + list(DEMOGRAPHICS)
)


def _row_starts(offsets: np.ndarray) -> np.ndarray:
    return np.repeat(offsets[:-1], np.diff(offsets))


def _last_index(observed: np.ndarray, starts: np.ndarray) -> np.ndarray:
    """Index of the latest observed row at or before each row, within the patient; -1 if none."""
    idx = np.where(observed, np.arange(observed.size), -1)
    np.maximum.accumulate(idx, out=idx)
    idx[idx < starts] = -1
    return idx


def build_features(values: np.ndarray, offsets: np.ndarray) -> np.ndarray:
    """(rows, 41) cohort values + patient offsets -> (rows, len(FEATURE_NAMES)) float32."""
    n = values.shape[0]
    starts = _row_starts(offsets)
    time = values[:, _IDX[TIME_COLUMN]]
    out = np.empty((n, len(FEATURE_NAMES)), dtype=np.float32)
    k = len(MEASUREMENTS)
    for j, m in enumerate(MEASUREMENTS):
        col = values[:, _IDX[m]]
        last = _last_index(~np.isnan(col), starts)
        has = last >= 0
        safe = np.where(has, last, 0)
        out[:, j] = np.where(has, col[safe], np.nan)
        out[:, k + j] = np.where(has, time - time[safe], np.nan)
    base = 2 * k
    rows = np.arange(n)
    lo = np.maximum(rows - (WINDOW - 1), starts)
    for j, m in enumerate(VITALS):
        col = values[:, _IDX[m]]
        cs = np.concatenate([[0.0], np.cumsum(np.nan_to_num(col))])
        cc = np.concatenate([[0], np.cumsum(~np.isnan(col))])
        total, count = cs[rows + 1] - cs[lo], cc[rows + 1] - cc[lo]
        with np.errstate(invalid="ignore", divide="ignore"):
            out[:, base + j] = np.where(count > 0, total / np.maximum(count, 1), np.nan)
    base += len(VITALS)
    for j, c in enumerate(DEMOGRAPHICS):
        out[:, base + j] = values[:, _IDX[c]]
    return out


def patient_features(history: np.ndarray) -> np.ndarray:
    """Features for a single patient history (hours, 41)."""
    return build_features(history, np.array([0, history.shape[0]]))
