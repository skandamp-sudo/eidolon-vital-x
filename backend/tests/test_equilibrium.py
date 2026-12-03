"""Numerical and pre-access gates using synthetic data only."""

import json

import numpy as np
import pytest
from sklearn.metrics import average_precision_score, brier_score_loss, roc_auc_score

from vitalx.evidence.cluster import summarize_clusters
from vitalx.evidence.evaluate import patient_level
from vitalx.evidence.reservation import checkpoint, reserve
from vitalx.evidence.utility import normalized_utility, patient_utility


def test_utility_landmarks():
    # First label at 10. Oracle best starts at 4, peaks at 10, ends at 19.
    y = np.arange(23) >= 10
    none = np.zeros(23)
    assert patient_utility(y, none) == pytest.approx(-10)
    for i, improvement in [(0, -0.05), (4, 0), (7, 0.5), (10, 1), (13, 4 / 3), (19, 2), (20, 0)]:
        pred = none.copy()
        pred[i] = 1
        assert patient_utility(y, pred) == pytest.approx(-10 + improvement)
    assert normalized_utility([y], [(np.arange(23) >= 4) & (np.arange(23) <= 19)]) == pytest.approx(
        1
    )
    assert normalized_utility([y], [none]) == 0
    assert patient_utility(none, np.ones(23)) == pytest.approx(-1.15)
    assert normalized_utility([none], [none]) is None
    with pytest.raises(ValueError):
        patient_utility([2], [1])


def test_bootstrap_matches_literal_patient_resampling():
    ys = [np.array([1]), np.array([0, 0, 1, 0]), np.array([1, 1])]
    ps = [np.array([0.4]), np.array([0.9, 0.1, 0.4, 0.2]), np.array([0.4, 0.7])]
    result = summarize_clusters(ys, ps, 0.4, n_boot=60)
    rng = np.random.default_rng(42)

    def measure(indices):
        y = np.concatenate([ys[i] for i in indices])
        p = np.concatenate([ps[i] for i in indices])
        bins = np.digitize(p, np.linspace(0, 1, 11)[1:-1])
        ece = sum(abs((p[bins == b] - y[bins == b]).sum()) for b in range(10)) / len(y)
        return {
            "auroc": roc_auc_score(y, p) if len(set(y)) == 2 else None,
            "auprc": average_precision_score(y, p),
            "brier": brier_score_loss(y, p),
            "ece": ece,
            "utility": normalized_utility(
                [ys[i] for i in indices], [ps[i] >= 0.4 for i in indices]
            ),
        }

    draws = [measure(rng.integers(3, size=3)) for _ in range(60)]
    for name, point in measure(range(3)).items():
        metric = result["metrics"][name]
        assert metric["point"] == pytest.approx(point)
        values = [r[name] for r in draws if r[name] is not None]
        assert metric["defined_draws"] == len(values)
        np.testing.assert_allclose(metric["ci95"], np.quantile(values, [0.025, 0.975]))


@pytest.mark.parametrize("label", [0, 1])
def test_single_class(label):
    y = np.full(4, label)
    p = np.full(4, 0.5)
    result = summarize_clusters([y], [p], 0.6, n_boot=4)
    assert result["metrics"]["auroc"] == {"point": None, "ci95": None, "defined_draws": 0}
    assert result["metrics"]["brier"]["point"] == 0.25
    assert result["metrics"]["auprc"]["point"] == (1 if label else None)
    assert result["at_threshold"]["ppv"] is None
    levels = patient_level([y], [p], 0.6)
    assert levels["non_septic_with_any_alert" if label else "septic_flagged_before_onset"] is None


def test_reservation_exclusion_resume_and_completion(tmp_path):
    with pytest.raises(PermissionError), reserve(tmp_path, "one", True):
        pytest.fail("read precedes reservation")
    with reserve(tmp_path, "one", False) as db:
        with pytest.raises(BlockingIOError), reserve(tmp_path, "one", True):
            pytest.fail("concurrent access")
        checkpoint(db, "fixture", {"done": True})
    for identity, resume in [("two", True), ("one", False)]:
        with pytest.raises(PermissionError), reserve(tmp_path, identity, resume):
            pytest.fail("invalid continuation")
    with reserve(tmp_path, "one", True) as db:
        assert json.loads(db.execute("SELECT record FROM patients").fetchone()[0]) == {"done": True}
        with db:
            db.execute("UPDATE run SET state='complete'")
    with pytest.raises(PermissionError), reserve(tmp_path, "one", True):
        pytest.fail("duplicate evaluation")


def test_panel_requests_and_denominators(monkeypatch):
    from pathlib import Path

    monkeypatch.syspath_prepend(str(Path(__file__).resolve().parents[2] / "scripts"))
    from equilibrium import compare

    def row(base, scores, flag):
        return {
            "base": base,
            "scores": scores,
            "flags": [flag] * 36,
            "y": 0,
            "ever_septic": 0,
            "panel_ms": 1,
            "guard_ms": 1,
        }

    rows = {
        "a": row(0.1, [0.8] + [0.1] * 35, False),
        "b": row(0.8, [0.8] * 36, True),
        "c": row(0.1, [0.3] * 36, False),
        "d": row(0.1, [None] + [0.1] * 35, True),
    }
    report = compare(rows, 0.5, 0.15, ["A", "B", "C", "D10"])
    assert report["induced"] == 1 and report["unscorable"] == 1
    a, b, c, d = report["policies"].values()
    assert (a["requests"], b["requests"], c["requests"], d["requests"]) == (3, 2, 1, 1)
    assert (a["flagged"], b["flagged"], c["missed"]) == (1, 1, 1)
    assert b["selective_error"]["point"] == 0.5


def test_changed_freeze_and_reference_block_before_patient_reader(tmp_path, monkeypatch):
    from pathlib import Path

    monkeypatch.syspath_prepend(str(Path(__file__).resolve().parents[2] / "scripts"))
    import equilibrium_holdout as runner
    from equilibrium_reference import verify

    path = tmp_path / "freeze.json"
    path.write_text("{}")
    monkeypatch.setattr(runner, "PUBLIC", tmp_path)
    monkeypatch.setattr(runner, "inputs", lambda *_: pytest.fail("partition accessed"))
    with pytest.raises(ValueError, match="manifest"):
        runner.run("0" * 64, path, False)
    with pytest.raises(ValueError, match="fingerprint"):
        verify(path)


def test_scientific_discrepancy_seals_the_run(tmp_path):
    with pytest.raises(ValueError), reserve(tmp_path, "fixture", False):
        raise ValueError("synthetic integrity discrepancy")
    with pytest.raises(PermissionError), reserve(tmp_path, "fixture", True):
        pytest.fail("scientific stop must survive process exit")


def test_panel_agrees_with_deployed_stability_engine_on_synthetic_history(monkeypatch):
    from pathlib import Path

    monkeypatch.syspath_prepend(str(Path(__file__).resolve().parents[2] / "scripts"))
    from equilibrium import panel

    from vitalx.core.features import patient_features
    from vitalx.data.schema import EXPECTED_COLUMNS
    from vitalx.lab.scenarios import default_panel
    from vitalx.lab.stability import assess_stability

    class SyntheticModel:
        def predict_features(self, x):
            return np.nan_to_num(x[:, 0], nan=0.0) / 200

        def predict_hourly(self, h):
            return self.predict_features(patient_features(h))

    history = np.zeros((12, 41))
    history[:, EXPECTED_COLUMNS.index("ICULOS")] = np.arange(1, 13)
    history[:, EXPECTED_COLUMNS.index("HR")] = 80 + np.arange(12)
    model = SyntheticModel()
    observed = panel(model, history[:8])
    reference = assess_stability(model, history, 8, default_panel(8), threshold=0.45)
    assert observed["base"] == reference.baseline_risk
    np.testing.assert_array_equal(observed["scores"], list(reference.scenario_risks.values()))
