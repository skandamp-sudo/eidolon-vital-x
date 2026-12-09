from pathlib import Path

import numpy as np
from hypothesis import given, settings
from hypothesis import strategies as st

from vitalx.core.features import patient_features
from vitalx.core.trends_experimental import transform
from vitalx.data.schema import EXPECTED_COLUMNS as F
from vitalx.lab.physical import Intervention
from vitalx.lab.physical import transform as intervene
from vitalx.lab.synthetic import synthetic_rows


def test_frozen_api_prediction_invariant_to_future_import(monkeypatch):
    from vitalx.api import predict, studio_data
    from vitalx.api.schemas import PredictRequest

    root = Path(__file__).resolve().parents[2] / "release-models"
    monkeypatch.setenv("VITALX_MODELS_DIR", str(root))
    monkeypatch.setenv("VITALX_ACTIVE_MODEL", studio_data.MODEL)
    monkeypatch.setenv("VITALX_STUDIO_LOCAL", "1")
    monkeypatch.setattr(studio_data, "SYNTHETIC", studio_data.OrderedDict())
    predict._model.cache_clear()
    try:
        scores = []
        for future in (60, 160):
            lines = [",".join(studio_data.SYN_HEADER)]
            for hour, hr in enumerate((80, 85, future), start=1):
                cells = {"ICULOS": str(hour), "HR": str(hr)}
                lines.append(",".join(["1", *(cells.get(k, "") for k in studio_data.FIELDS)]))
            rows = studio_data.parse_table("\n".join(lines), True)
            ref = studio_data.retain(rows)
            scores.append(
                predict.predict(
                    PredictRequest(model_id=studio_data.MODEL, patient_ref=ref, hour=2)
                ).risk
            )
        assert scores[0] is not None and scores[0] == scores[1]
    finally:
        predict._model.cache_clear()


@settings(max_examples=24, deadline=None, derandomize=True)
@given(
    st.integers(1, 30), st.floats(-100, 200, allow_nan=False, allow_infinity=False), st.booleans()
)
def test_future_invariance(cut, value, missing):
    h = synthetic_rows("SYN-002")
    h[:cut:3, F.index("HR")] = np.nan
    altered = h.copy()
    altered[cut:, :8] = np.nan if missing else value
    np.testing.assert_equal(patient_features(h)[:cut], patient_features(altered[:cut]))
    np.testing.assert_equal(transform(h[:cut]), transform(altered)[:cut])
    fault = Intervention("test", "bias", (("HR", 3),))
    np.testing.assert_equal(intervene(h[:cut], fault), intervene(altered[:cut], fault))


def test_trend_windows_and_alert_boundaries(monkeypatch):
    monkeypatch.syspath_prepend(str(Path(__file__).resolve().parents[2] / "scripts"))
    from veritas_alerts import notifications

    h = synthetic_rows("SYN-001")[:3].copy()
    h[:, F.index("ICULOS")] = [1, 7, 13]
    h[:, F.index("HR")] = [1, 7, 13]
    np.testing.assert_allclose(transform(h)[-1, 0], [7, 13, 1, 6])
    p = np.array([0.5, 0.6, 0.4, 0.7])
    t = np.array([1, 2, 3, 9])
    assert notifications("two_consecutive", p, t, 0.5).tolist() == [False, True, False, False]
    assert notifications("budget_one", p, t, 0.5).tolist() == [True, False, False, False]
    assert notifications("cooldown_6h", p, t, 0.5).tolist() == [True, False, False, True]
