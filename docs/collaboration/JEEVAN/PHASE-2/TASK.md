<!-- package JEEVAN revision r3, source commit 9b00e843d040521602f05fa5cf7828f9d5da4980 -->
# Jeevan · Official Phase 2 · Challenge utility score and bootstrap confidence intervals

**Goal:** implement the official PhysioNet 2019 **normalized utility score**, plus patient-level bootstrap confidence intervals for metrics. The core already has AUROC, AUPRC, Brier score and ECE in `vitalx/core/metrics.py`. Your module adds the challenge's own metric and the uncertainty around all of them.

## Destinations

| Starter file | Repository path |
|---|---|
| `utility.py` | `backend/src/vitalx/evidence/utility.py` |
| `test_utility.py` | `backend/tests/test_utility.py` |

## Source of truth

The official scoring code is published with the dataset: `sources/evaluate_sepsis_score.py` at https://physionet.org/content/challenge-2019/1.0.0/ (Files → sources). Read its `compute_prediction_utility` and `evaluate_scores` functions and implement the same rules with numpy. **Do not copy the file into the repo.** Cite it in your docstring.

Key official parameters: `dt_early = -12`, `dt_optimal = -6`, `dt_late = 3`, `max_u_tp = 1`, `min_u_fn = -2`, `u_fp = -0.05`, `u_tn = 0`. The septic onset is recovered from the label (the first `SepsisLabel = 1` hour plus 6).

## Contract

```python
def patient_utility(labels: np.ndarray, predictions: np.ndarray) -> float:
    """Utility for one patient; labels and binary predictions are per hour (0/1)."""

def normalized_utility(labels_by_patient: list[np.ndarray],
                       predictions_by_patient: list[np.ndarray]) -> float:
    """(observed - inaction) / (optimal - inaction), as in the official evaluation."""

def bootstrap_ci(metric, groups: list, n_boot: int = 1000, seed: int = 42,
                 alpha: float = 0.05) -> tuple[float, float, float]:
    """Resample PATIENTS with replacement; return (point, lower, upper)."""
```

## Rules

- Resample patients, never individual hours, because hours of one patient are correlated.
- Deterministic: the same seed gives the same interval.
- Test only on synthetic arrays. Real results come later, from the team lead's evaluation run on the test split.
- `groups` is a list with one item per patient. The evaluation runner passes `(labels, risks)` tuples of numpy arrays and a `metric` that takes such a list and returns a float. `bootstrap_ci` must not look inside the items.
- Some resamples can contain only one class, which makes AUROC undefined (`ValueError`). Skip a resample whose metric raises `ValueError`, and compute the interval from the rest. Report the point estimate from the full, unresampled `groups`.

## Acceptance criteria

- [ ] `patient_utility` matches hand-computed values for: a non-septic patient with no alarms (0), a non-septic patient with 3 alarms (−0.15), and a septic patient with an alarm exactly at the optimal time
- [ ] `normalized_utility` of perfect predictions is 1.0, and of never predicting is 0.0
- [ ] `bootstrap_ci` lower ≤ point ≤ upper, reproducible with the same seed
- [ ] pytest, ruff and mypy pass; the pull request contains only your two files

## Commit

- Branch: `jeevan/phase2-utility-bootstrap`
- Commit message: `feat(evidence): add official challenge utility score and patient bootstrap CIs`

## Integration

Already wired: `backend/src/vitalx/evidence/evaluate.py` imports `vitalx.evidence.utility` and refuses the frozen test run until your module provides `patient_utility`, `normalized_utility` and `bootstrap_ci` with exactly these signatures. Do not edit `evaluate.py`; it is run once, by the team lead.
