# ML track

**Owner:** _team assigns_ · **Owns:** `backend/src/vitalx/core/**`, `backend/src/vitalx/guard/**`, `experiments/**` · **Reads, does not edit:** `vitalx/data/**`, `vitalx/contracts.py`

Read [RESEARCH_PROTOCOL.md](../RESEARCH_PROTOCOL.md) first. Its leakage rules are mandatory.

Stack: numpy, pandas and scikit-learn as pinned in `backend/pyproject.toml`. CPU only, and peak RAM must stay under 8 GB. Adding a library (for example LightGBM) needs team agreement and a pinned version.

## Tasks

| # | Task | Done when |
|---|---|---|
| M1 | Feature builder: per-hour features from `observed_history` (last value, time since last measurement, rolling mean and slope over 6 h and 24 h, missingness indicators) | A unit test proves the features at hour t are unchanged when rows after t are altered |
| M2 | Baseline 1: logistic regression on M1 features. Imputation and scaling fitted on `train` only | Implements `RiskModel`; patient-grouped 5-fold CV inside `train` |
| M3 | Baseline 2: `HistGradientBoostingClassifier` | Same protocol as M2; hyperparameters chosen by CV inside `train` only |
| M4 | Calibration: isotonic or Platt, fitted on `calibration` only; reliability curve, Brier score, ECE | Calibrator never sees `train` or `test` |
| M5 | GUARD checks implementing `IntegrityChecker`: missing, stale (no new value for more than N h), implausible (documented physiological ranges with sources), suspicious change | Every range and threshold cites a source; flags never modify data |
| M6 | Evaluation script: AUROC, AUPRC and challenge utility on `test`, overall and per hospital, with patient-bootstrap CIs | Run once per frozen model; results saved with seed and commit SHA |

## Hard rules

- Never fit anything on `calibration` or `test` except as stated above. Never choose thresholds on `test`.
- `SepsisLabel` is used as published; never shift it.
- Do not use `hospital` or `patient_id` as features.
- Save models to `models/` (gitignored). Commit code and result summaries, never binaries or data.
- Report real numbers only, each with the command that produced it.

## Starter template

Copy this into `backend/src/vitalx/core/baseline.py` yourself.

```python
import numpy as np
from vitalx.contracts import RiskModel
from vitalx.data.features import observed_history, predictor_matrix

class LastValueLogistic:  # satisfies RiskModel
    name = "last-value-logistic"

    def fit(self, cohort, train_ids): ...           # TODO(M2): fit imputer, scaler, model on train only
    def predict_hourly(self, history: np.ndarray) -> np.ndarray:
        ...                                          # TODO(M2): one risk per row, using rows <= t
```

## Verify

```bash
cd backend && uv run pytest && uv run ruff check src tests && uv run mypy
```

```bash
cd backend && PYTHONPATH=src uv run python -m vitalx.data.pipeline
```

The second command rebuilds the cohort. Check that `split_manifest.csv`'s SHA-256 matches the value in `docs/DATASET.md`.
