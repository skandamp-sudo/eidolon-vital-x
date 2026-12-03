"""Guards on the shared contracts. Implementations get their own tests in their packages."""

import numpy as np

from vitalx.contracts import RiskModel, StabilityVerdict


class _ConstantModel:
    name = "constant"

    def predict_hourly(self, history: np.ndarray) -> np.ndarray:
        return np.full(history.shape[0], 0.5)


def test_risk_model_protocol_is_structural():
    assert isinstance(_ConstantModel(), RiskModel)
    assert not isinstance(object(), RiskModel)


def test_unavailable_risk_is_its_own_verdict():
    assert StabilityVerdict.UNAVAILABLE not in (StabilityVerdict.STABLE,)
    assert "low" not in StabilityVerdict.UNAVAILABLE.value
