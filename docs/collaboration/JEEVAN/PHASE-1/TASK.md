<!-- package JEEVAN revision r4, source commit 6eb86f940fb7c59d3be93de17f1fb2fbffd5a7fd -->
# Jeevan · Official Phase 1 · Causal trend features

**Goal:** add short-term trend features for vital signs (how much a vital rose or fell, its recent minimum and maximum) **without ever using future hours**. The core feature builder already provides last values and time since measurement; your module adds trends on top.

## Destinations in the repository

| Starter file in this package | Put it at (repository path) |
|---|---|
| `trend_features.py` | `backend/src/vitalx/core/trend_features.py` |
| `test_trend_features.py` | `backend/tests/test_trend_features.py` |

## Interfaces you use (already in the repo)

- **Cohort layout:** `values` is a float64 array `(rows, 41)` in `vitalx.data.schema.EXPECTED_COLUMNS` order, with NaN for "not measured". `offsets` gives each patient's row range: patient i is `values[offsets[i]:offsets[i+1]]`, rows sorted by hour.
- **Helpers you may reuse** from `vitalx.core.features`:
  - `_row_starts(offsets)`: for each row, the index of its patient's first row
  - `_last_index(observed, starts)`: the latest observed row at or before each row (−1 if none)
- **Causality check:** `vitalx.data.causality.assert_causal(fn, history)` raises if `fn`'s output at hour t changes when any hour after t changes.

## Your contract (the team lead integrates against exactly this)

```python
TREND_VITALS = ("HR", "MAP", "Resp", "O2Sat", "SBP", "Temp")
TREND_FEATURE_NAMES: list[str]  # e.g. "HR_min12h", "HR_max12h", "HR_delta6h", ...

def trend_features(values: np.ndarray, offsets: np.ndarray) -> np.ndarray:
    """(rows, len(TREND_FEATURE_NAMES)) float32. Row t uses only rows <= t of the same patient."""
```

For each vital in `TREND_VITALS`:

| Feature | Definition at row t |
|---|---|
| `{v}_min12h` | Minimum **observed** value over rows t−11 … t of the same patient (NaN if none) |
| `{v}_max12h` | Maximum observed value over the same window |
| `{v}_delta6h` | Last observed value at t, minus the last observed value at t−6 (NaN if either is missing or t−6 is before the patient's first row) |

## Rules

- Use the patient's own rows only. A window must never reach into the previous patient's rows.
- **No interpolation and no back-filling.** If nothing was observed yet, the result is NaN.
- Do not modify `values`. Return a new array.
- Simple loops over patients are fine; it must finish on the full cohort (1.55M rows) in under about 2 minutes and 2 GB RAM.

## Acceptance criteria

- [ ] `trend_features` returns shape `(rows, 18)` and dtype float32, with names in `TREND_FEATURE_NAMES`
- [ ] Your tests cover: causality (`assert_causal`), a hand-computed example, NaN when unobserved, no leak between two patients, input unchanged
- [ ] `uv run pytest`, `uv run ruff check src tests` and `uv run mypy` pass
- [ ] The pull request contains only your two files

## Verify

```bash
cd backend && uv sync && uv run pytest tests/test_trend_features.py -v
```

```bash
cd backend && uv run pytest && uv run ruff check src tests && uv run mypy
```

## Commit

- Branch: `jeevan/phase1-implementation`
- Commit message: `feat(ml): add causal 12h min/max and 6h delta trend features`

## Integration (team lead, after merge)

The team lead appends your columns in `core/features.build_features` behind a new `FEATURE_VERSION = "causal-v2"`, re-runs the causality tests, and compares baselines with and without trends on **train-partition cross-validation only**.
