"""Starter for: backend/tests/test_trend_features.py (Jeevan T G). Complete the TODOs yourself."""

import numpy as np

from vitalx.core.trend_features import TREND_FEATURE_NAMES, trend_features
from vitalx.data.causality import assert_causal
from vitalx.data.schema import EXPECTED_COLUMNS

HR = EXPECTED_COLUMNS.index("HR")
T = EXPECTED_COLUMNS.index("ICULOS")


def make_history(hr_values):
    """One patient, one row per hour, only HR filled (others NaN)."""
    h = np.full((len(hr_values), 41), np.nan)
    h[:, T] = np.arange(1, len(hr_values) + 1)
    h[:, HR] = hr_values
    return h


def one_patient(h):
    return trend_features(h, np.array([0, h.shape[0]]))


def test_shape_and_names():
    out = one_patient(make_history([80.0] * 5))
    assert out.shape == (5, len(TREND_FEATURE_NAMES))
    assert out.dtype == np.float32


def test_is_causal():
    h = make_history([70, 72, np.nan, 90, 85, 88, 95, 100, np.nan, 110, 105, 99, 97, 96])
    assert_causal(one_patient, h)


# TODO 1: hand-computed example, e.g. HR = [70, 80, 60, 90, 75, 85, 95]
#         check HR_min12h, HR_max12h at the last row, and HR_delta6h (95 - 70 = 25)
# TODO 2: a patient with HR never measured -> all HR trend features are NaN
# TODO 3: two patients back to back -> the second patient's first row ignores the first patient
# TODO 4: the input array is unchanged after calling trend_features
