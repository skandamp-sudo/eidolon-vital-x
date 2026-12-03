# Evaluation results

**Equilibrium completed the independent evaluation.** [Equilibrium results](docs/EQUILIBRIUM-RESULTS.md) includes the 600-stay candidate comparison, all held-out endpoints and their uncertainty. The original Omega results below concern development data. Training-only three-fold, patient-grouped CV yielded mean AUROC/AUPRC of 0.790/0.081 for logistic regression and 0.820/0.095 for HGB. The calibration dry run on all 6,050 calibration patients recorded 5.56 flagged hours per 24 hours among never-positive stays.

## Matched late-hour comparison

Each of 24 selected calibration stays contributes its last recorded hour. Twelve had sepsis. Each stay contributes equally. Each corruption arm uses 36 equally weighted, independent copies per stay. None of these 864 copies constitutes a new patient.

| Input | Decisions | TN / FP / FN / TP | AUROC | AUPRC | Sensitivity | Specificity | PPV | F1 | Brier | ECE |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Recorded, logistic | 24 | 8 / 4 / 0 / 12 | .882 | .873 | 1 | .667 | .750 | .857 | .433 | .455 |
| Recorded, HGB | 24 | 10 / 2 / 0 / 12 | .955 | .953 | 1 | .833 | .857 | .923 | .439 | .464 |
| Corrupted, HGB | 864 | 337 / 95 / 8 / 424 | .949 | .945 | .981 | .780 | .817 | .892 | .436 | .461 |
| Automatic after verification policy | 36 | 36 / 0 / 0 / 0 | — | — | — | 1 | — | — | — | — |

The retained arm contains only the 36 copies of one negative stay. Its zero classification errors tell us very little. Dashes denote unreported or undefined values. ECE uses ten equal-width probability bins. The calibration plot separately displays four equal-count groups. Sample enrichment and the choice of last hour substantially change the positive prevalence relative to training hours.

## Measurement sensitivity and workload

- **37/864** decisions crossed the threshold (4.28%, descriptive stay-bootstrap 95% interval 1.62–8.45%). Of those, 34 became wrong relative to the label and three became correct.
- **23/24** assessments requested verification (95.83%, interval 87.5–100%). All 34 newly wrong decisions fell in flagged stays. Crossing the threshold is itself a trigger for review, so this overlap follows from how we defined the policy. There was no human verification or observed prevention of harm.
- The largest signal/fault mean absolute shift was **temperature over-read, 3.70 percentage points**. Across signals, over-read had the largest mean shift (0.81 points), followed by dropout (0.66 points).
- Using panel width to rank stays, the scenario classification error was **9.72%, 14.58%, 10.80% and 11.92%** at 25%, 50%, 75% and 100% coverage. Narrower panels did not consistently select more accurate predictions. Width ranking is a descriptive analysis distinct from the frozen binary review rule.
- Across the complete trajectories of the same selected stays, 12/12 positive stays had at least one alert before inferred onset. Median first-alert lead was 45.5 hours. Eight of 12 negative stays had an alert, with **4.635 flagged hours per 24 recorded hours**. A very early first alert can reflect low specificity. First-hour-positive stays were excluded by this sample’s selection rule.
- Median compute time on the demo CPU was **4.4 ms** for HGB inference on a stay’s precomputed features and **63.1 ms** for creating fault features and scoring a batch of 36 endpoints. The latter excludes recorded-baseline scoring, HTTP and browser rendering. The fresh comparison took 8.32 s including validation. The original application uses a different scoring path.

[Recorded aggregates and curves](frontend/src/workspaces/evidence/calibration-audit.json) · [Selection and denominators](RESEARCH-METHODOLOGY.md) · [Frozen protocol and full development reports](docs/EVALUATION_PROTOCOL.md)
