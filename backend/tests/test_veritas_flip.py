import time

import numpy as np
import pytest

from vitalx.data.schema import EXPECTED_COLUMNS
from vitalx.lab.flip import assess, search
from vitalx.lab.synthetic import synthetic_rows


@pytest.mark.parametrize("positive", [True, False])
def test_nonmonotone_both_directions_and_equality(positive):
    def score(x):
        d = x if positive else -x
        return 0.5 if 0.24 <= d <= 0.26 or d >= 0.7 else 0.3

    a = search(score, 0.5, 1, 41)
    b = search(score, 0.5, 1, 41)
    assert 0.24 <= a["magnitude"] <= 0.25
    assert a["direction"] == ("increase" if positive else "decrease")
    assert a["changed_alert"] and a["evaluations"] == 41
    assert a["evaluated_points"] == b["evaluated_points"]
    assert len(a["unresolved_intervals"]) == 40


def test_unseen_narrow_island_and_single_crossing():
    assert search(lambda x: float(0.017 < x < 0.018), 0.5, 1, 17)["delta"] is None
    assert search(lambda x: 0.5 if x < 0.6 else 0.49, 0.5, 1, 21)["original_alert"]
    assert search(lambda x: 0.2, 0.5, 1, 6)["evaluations"] == 6
    with pytest.raises(ValueError):
        search(lambda x: np.nan, 0.5, 1, 10)
    with pytest.raises(ValueError):
        search(lambda x: 0.2, 0.5, 1, 66)
    with pytest.raises(TimeoutError):
        search(lambda x: time.sleep(0.01) or 0.2, 0.5, 1, 5, 0.001)


def test_absent_measurement():
    rows = synthetic_rows("SYN-002")
    rows[:, EXPECTED_COLUMNS.index("Temp")] = np.nan
    with pytest.raises(ValueError, match="no observed"):
        assess(None, rows, 0.5, "Temp", 0.5)
