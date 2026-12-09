import numpy as np
import pytest

from vitalx.data.schema import EXPECTED_COLUMNS as F
from vitalx.lab.physical import physical_panel, transform
from vitalx.lab.synthetic import synthetic_rows


def test_physical_interventions_preserve_observations_and_labels():
    h = synthetic_rows("SYN-002")
    h[-1, F.index("Lactate")] = 19.8
    original = h.copy()
    for item in physical_panel():
        altered = transform(h, item)
        np.testing.assert_equal(h, original)
        np.testing.assert_equal(altered[:-6], h[:-6])
        np.testing.assert_equal(altered[np.isnan(h)], np.nan)
        np.testing.assert_equal(altered[:, -1], h[:, -1])
        if item.kind == "unit":
            assert altered[-1, F.index("Lactate")] == pytest.approx(2.2, abs=0.005)
        if item.name == "Shared BP offset":
            for ch in ("SBP", "MAP", "DBP"):
                np.testing.assert_allclose(altered[-6:, F.index(ch)], h[-6:, F.index(ch)] + 5)
    assert len({i.name for i in physical_panel()}) == 34
