"""Synthetic unit checks for the offline analysis without private source files."""

from pathlib import Path

import numpy as np


def test_strict_band_and_tie_reproducibility(monkeypatch):
    monkeypatch.syspath_prepend(str(Path(__file__).resolve().parents[2] / "scripts"))
    from band_baseline import band_width, characterize, cluster_weights, stats, top

    from vitalx.lab.scenarios import default_panel

    count = len(default_panel(1))
    rows = []
    for i, (p, y, s) in enumerate([(0.5, 1, 0.4), (0.4, 0, 0.5), (0.5, 0, 0.5), (0.4, 0, 0.4)]):
        rows.append(
            {
                "ref": str(i // 2),
                "row": i,
                "group": i // 2,
                "base": p,
                "scores": [s] * count,
                "flags": [False] * count,
                "y": y,
            }
        )
    data = characterize(rows, 0.5, 0.3)
    assert data["induced"].sum() == 2 * count
    assert data["V1"].tolist() == [True, True, False, False]
    k = band_width(data["distance"], 0.5)
    assert (data["distance"] < k).sum() == 2
    selected = top(data["band_order"], 2)
    assert selected.sum() == 2
    weights = cluster_weights(rows)
    np.testing.assert_array_equal(weights[:, 0], weights[:, 1])
    result, _ = stats(data, np.ones(4, bool), weights)
    assert result["capture"]["point"] == 1
    assert result["retained_error"] == {"point": None, "ci95": None, "defined_draws": 0}
