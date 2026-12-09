from pathlib import Path

import numpy as np
import pytest


def test_calibration_endpoints_and_undefined_slope(monkeypatch):
    monkeypatch.syspath_prepend(str(Path(__file__).resolve().parents[2] / "scripts"))
    from veritas_calibration import analyze

    result = analyze([np.array([0.0, 1.0])], [np.array([0.0, 1.0])], np.ones((2, 1)))
    assert result["brier"]["point"] == 0
    assert result["bins"][0]["n"] == result["bins"][9]["n"] == 1
    assert result["calibration_slope"] is None
    result = analyze([np.array([0.0, 0.0])], [np.array([0.5, 0.5])], np.ones((2, 1)))
    assert result["brier"]["point"] == pytest.approx(0.25)
    assert result["ece"] == pytest.approx(0.5)
    assert result["citl_logit_offset"] is None
