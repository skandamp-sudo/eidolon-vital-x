import numpy as np
import pytest
from conftest import HEADER, synthetic_rows

from vitalx.data.causality import assert_causal
from vitalx.data.ingest import COL, parse_psv_text

HR = COL["HR"]


@pytest.fixture
def history():
    rec = parse_psv_text("\n".join([HEADER, *synthetic_rows(12, onset=8, seed=3)]), "A-p1", "A")
    return rec.values


def last_observed_hr(h):  # causal: forward fill
    out, last = np.full(h.shape[0], np.nan), np.nan
    for i, v in enumerate(h[:, HR]):
        last = v if not np.isnan(v) else last
        out[i] = last
    return out


def patient_mean_hr(h):  # leaky: uses the whole stay
    return np.full(h.shape[0], np.nanmean(h[:, HR]))


def next_hour_hr(h):  # leaky: looks one hour ahead
    return np.append(h[1:, HR], np.nan)


def test_causal_function_passes(history):
    assert_causal(last_observed_hr, history)


@pytest.mark.parametrize("leaky", [patient_mean_hr, next_hour_hr])
def test_leaky_functions_are_caught(history, leaky):
    with pytest.raises(AssertionError):
        assert_causal(leaky, history)


def test_wrong_output_length_rejected(history):
    with pytest.raises(AssertionError):
        assert_causal(lambda h: h[:-1, HR], history)
