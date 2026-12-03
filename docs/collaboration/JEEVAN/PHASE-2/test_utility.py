"""Starter for: backend/tests/test_utility.py (Jeevan T G). Synthetic arrays only."""

import numpy as np
import pytest

from vitalx.evidence.utility import bootstrap_ci, normalized_utility, patient_utility


def test_non_septic_without_alarms_is_zero():
    y = np.zeros(20)
    assert patient_utility(y, np.zeros(20)) == 0.0


def test_non_septic_false_alarms_cost_u_fp_each():
    y = np.zeros(20)
    p = np.zeros(20)
    p[[3, 7, 9]] = 1
    assert patient_utility(y, p) == pytest.approx(-0.15)


# TODO 1: a septic patient with an alarm exactly at t_sepsis + DT_OPTIMAL earns max utility (1.0)
# TODO 2: normalized_utility of the optimal predictions == 1.0; of all zeros == 0.0
# TODO 3: bootstrap_ci returns lower <= point <= upper and is identical for the same seed
