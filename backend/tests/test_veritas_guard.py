import numpy as np
import pytest

from vitalx.data.schema import EXPECTED_COLUMNS as F
from vitalx.guard.research import assess
from vitalx.lab.synthetic import synthetic_rows


def test_clinical_and_structural_boundaries():
    rows = synthetic_rows("SYN-002")[-2:].copy()
    for temp, oxygen, kinds in [(35.0, 100.0, set()), (32.64, 100.01, {"clinical", "physical"})]:
        rows[-1, [F.index("Temp"), F.index("O2Sat")]] = [temp, oxygen]
        assert {r["kind"] for r in assess(rows)} & {"clinical", "physical"} == kinds
    rows[-1, F.index("HR")] = np.inf
    assert any(r["kind"] == "structural" for r in assess(rows))


def test_time_and_provenance():
    rows = synthetic_rows("SYN-002")[-6:].copy()
    rows[:, F.index("ICULOS")] = [1, 2, 3, 4, 5, 10]
    rows[:, F.index("HR")] = [60, 61, 62, 63, 64, 69]
    rows[-1, [F.index("SBP"), F.index("DBP"), F.index("MAP")]] = [120, 60, 110]

    def kinds(**options):
        return {r["kind"] for r in assess(rows, **options)}

    assert "temporal_jump" not in kinds(jump_rates={"HR": 1.0})
    assert {"temporal_jump", "temporal_drift"} <= kinds(
        jump_rates={"HR": 0.9}, drift_rates={"HR": 0.9}
    )
    assert "cross_channel" not in kinds(map_tolerance=10)
    assert "cross_channel" in kinds(shared_bp_observation=True, map_tolerance=10)
    rows[-1, F.index("SBP")] = np.nan
    assert "cross_channel" not in kinds(shared_bp_observation=True, map_tolerance=10)
    with pytest.raises(ValueError):
        assess(rows[::-1])
