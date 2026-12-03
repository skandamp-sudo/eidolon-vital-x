"""Threshold/stability policy maths, synthetic cases and the default scenario panel."""

import numpy as np
import pytest

from vitalx.core.policy import hourly_change_quantile, operating_point, threshold_for_sensitivity
from vitalx.data.schema import EXPECTED_COLUMNS, LABEL
from vitalx.lab.faults import MAX_SCENARIOS, validate
from vitalx.lab.scenarios import default_panel
from vitalx.lab.synthetic import CASES, synthetic_rows


def test_threshold_meets_target_sensitivity():
    rng = np.random.default_rng(0)
    y = (rng.random(5000) < 0.1).astype(int)
    p = np.clip(0.3 * y + rng.random(5000) * 0.7, 0, 1)
    for target in (0.5, 0.8, 0.95):
        t = threshold_for_sensitivity(y, p, target)
        assert operating_point(y, p, t)["sensitivity"] >= target
        # the next-higher positive score would fall below the target
        higher = np.sort(p[y == 1])[np.sort(p[y == 1]) > t]
        if higher.size:
            assert np.mean(p[y == 1] >= higher[0]) < target


def test_threshold_with_ties_keeps_target():
    # isotonic-style ties: many positives share the cut value exactly
    y = np.array([1] * 10 + [0] * 10)
    p = np.array([0.0166362] * 8 + [0.5, 0.6] + [0.01] * 10)
    t = threshold_for_sensitivity(y, p, 0.8)
    assert t == 0.0166362 and operating_point(y, p, t)["sensitivity"] == 1.0


def test_threshold_rejects_bad_input():
    with pytest.raises(ValueError):
        threshold_for_sensitivity(np.zeros(3), np.zeros(3), 0.8)
    with pytest.raises(ValueError):
        threshold_for_sensitivity(np.ones(3), np.zeros(3), 0)


def test_hourly_change_ignores_patient_boundaries():
    p = np.array([0.1, 0.1, 0.1, 0.9, 0.9])
    groups = np.array([1, 1, 1, 2, 2])
    assert hourly_change_quantile(p, groups, 1.0) == 0.0


def test_synthetic_cases_are_deterministic_and_unlabelled():
    for ref in CASES:
        a, b = synthetic_rows(ref), synthetic_rows(ref)
        assert a.shape == (CASES[ref].hours, len(EXPECTED_COLUMNS))
        np.testing.assert_array_equal(a, b)
        assert np.isnan(a[:, EXPECTED_COLUMNS.index(LABEL)]).all()


@pytest.mark.parametrize("hour", [1, 3, 24, 400])
def test_default_panel_is_valid(hour):
    panel = default_panel(hour)
    assert 0 < len(panel) <= MAX_SCENARIOS
    for s in panel:
        validate(s)
        assert s.rationale
