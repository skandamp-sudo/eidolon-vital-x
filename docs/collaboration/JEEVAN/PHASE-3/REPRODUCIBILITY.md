<!-- package JEEVAN revision r3, source commit 9b00e843d040521602f05fa5cf7828f9d5da4980 -->
# Reproducibility report

Author: Jeevan T G · Date: _fill in_ · Repository commit: _fill in SHA_

## Environment

| Item | Value |
|---|---|
| OS / CPU / RAM | |
| Python | |
| numpy / pandas / scikit-learn | |

## Data rebuild

| Check | Expected (docs/DATASET.md) | Observed | Match? |
|---|---|---|---|
| Files verified | 40,336 | | |
| Patients | 40,336 | | |
| Hourly rows | 1,552,210 | | |
| Sepsis patients | 2,932 | | |
| Split manifest SHA-256 | f87315d6…4017 | | |
| Second build: identical manifest | yes | | |

## Smoke-test determinism (train partition only)

| Run | CV fold AUROCs | Identical to run 1? |
|---|---|---|
| 1 | | n/a |
| 2 | | |

## Commands used

```text
(paste the exact commands you ran)
```

## Deviations and explanations

_None, or describe what differed and why._
