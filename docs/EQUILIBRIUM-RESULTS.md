# Equilibrium evaluation

**Decision.** Keep V1. No alternative met all three development criteria. Restricting review to threshold crossings preserved capture of all newly incorrect decisions, but raised the error rate among automatic decisions from 5.96% to 33.91%. Already-incorrect baseline decisions can remain incorrect under all 36 faults.

## Which patients support each result?

Training selection used patient-grouped cross-validation. The original Omega experiment used 24 enriched calibration stays at their final hour. V1 requested review on 23, flagged all 34 newly incorrect decisions and retained one stay (4.17% coverage). Equilibrium excluded these stays and sampled 600 further calibration patients uniformly. Hospital A supplied 307 and B supplied 293. Of 41 ever-septic stays, 18 sampled hours were label-positive. The independent primary evaluation used all 6,051 reserved stays. No test outcome informed policy selection.

## Development policy comparison

Each panel generated 36 determinate decisions. Intervals resample whole stays 1,000 times. Review and coverage use stays as the denominator. Retained error counts erroneous decisions among retained scenarios. The ranking budgets describe a batch queue with the observed ranking fixed for interval estimation.

| Rule | Requests / 600 | Automatic coverage (95% CI) | Newly wrong flagged / missed | Retained errors / decisions | Retained error (95% CI) | Rule time for 600 stays |
|---|---:|---:|---:|---:|---:|---:|
| V1 | 449 | 25.17% (21.83–28.50%) | 772 / 0 | 324 / 5436 | 5.96% (2.58–10.12%) | 0.063 ms |
| Crossing | 367 | 38.83% (35.00–43.17%) | 772 / 0 | 2844 / 8388 | 33.91% (27.83–39.92%) | 0.038 ms |
| Crossing on an observed flagged channel | 210 | 65.00% (61.00–68.84%) | 391 / 381 | 4220 / 14040 | 30.06% (25.96–34.01%) | 0.041 ms |
| Ranked 10% | 60 | 90.00% (87.67–92.33%) | 324 / 448 | 4242 / 19440 | 21.82% (18.57–25.16%) | 0.946 ms |
| Ranked 25% | 150 | 75.00% (71.66–78.50%) | 510 / 262 | 3456 / 16200 | 21.33% (17.77–25.10%) | 0.154 ms |

The 21,600 perturbations induced 772 new errors. V1 and crossing-only captured every one by construction. Crossing-only saved 82 reviews but exceeded the permitted 2 percentage point increase in retained error. The other three policies also missed induced errors. Median time for baseline and fault feature construction plus batched inference was 64.33 ms per stay. Structural Guard assessment added 0.51 ms. Rule timing excludes shared panel preprocessing, HTTP and rendering. No operator review time was measured.

## Independent primary outcomes

All 232,215 hours contributed, including 4,203 label-positive hours (1.81%). Of 440 septic stays, 63 were positive at their first recorded row. The public training dataset supplied both hospitals. This is an internal patient holdout. Intervals use 1,000 patient-cluster draws and retain hourly weighting within each draw.

| Metric, overall | Logistic regression (95% CI) | HGB (95% CI) |
|---|---:|---:|
| AUROC | 0.7933 (0.7752–0.8110) | 0.8322 (0.8149–0.8492) |
| Average precision | 0.0841 (0.0731–0.0991) | 0.1054 (0.0915–0.1237) |
| Brier | 0.0171 (0.0157–0.0186) | 0.0169 (0.0154–0.0183) |
| ECE, 10 bins | 0.0008 (0.0002–0.0025) | 0.0011 (0.0003–0.0028) |
| Normalized PhysioNet utility | 0.2140 (0.1499–0.2712) | 0.3515 (0.3039–0.3957) |

| Model / subset | Stays | Sensitivity | Specificity | PPV | Alert hours | Septic stays alerted before onset | Flagged hours / 24 h in never-septic stays |
|---|---:|---:|---:|---:|---:|---:|---:|
| LOGISTIC / all | 6051 | 80.4% | 62.3% | 3.78% | 38.5% | 94.8% | 8.024 |
| LOGISTIC / all excluding positive from hour 1 | 5988 | 83.3% | 62.3% | 3.43% | 38.5% | 96.8% | 8.024 |
| LOGISTIC / A | 3051 | 83.8% | 53.9% | 3.87% | 46.9% | 97.4% | 9.854 |
| LOGISTIC / A excluding positive from hour 1 | 3021 | 84.8% | 53.9% | 3.53% | 46.8% | 97.9% | 9.854 |
| LOGISTIC / B | 3000 | 75.1% | 71.0% | 3.63% | 29.7% | 90.6% | 6.196 |
| LOGISTIC / B excluding positive from hour 1 | 2967 | 80.8% | 71.0% | 3.25% | 29.7% | 94.9% | 6.196 |
| HGB / all | 6051 | 78.3% | 72.6% | 5.00% | 28.3% | 95.7% | 5.465 |
| HGB / all excluding positive from hour 1 | 5988 | 78.1% | 72.6% | 4.38% | 28.2% | 96.3% | 5.465 |
| HGB / A | 3051 | 78.7% | 65.7% | 4.84% | 35.3% | 96.3% | 6.897 |
| HGB / A excluding positive from hour 1 | 3021 | 78.2% | 65.7% | 4.35% | 35.2% | 96.2% | 6.897 |
| HGB / B | 3000 | 77.6% | 79.7% | 5.28% | 21.1% | 94.7% | 4.035 |
| HGB / B excluding positive from hour 1 | 2967 | 78.0% | 79.7% | 4.43% | 21.0% | 96.4% | 4.035 |

HGB flagged 28.34% of recorded hours. Five percent of flagged hours had a positive label. Although 95.68% of ever-septic stays had an alert before inferred onset, 69.60% of never-septic stays had at least one alert. The implied review workload limits how clinically meaningful an early first alert can be. The companion aggregate contains each subgroup’s utility, discrimination, calibration and intervals, plus lead time and all defined-draw counts.

## Independent fault panel

V1 requested review for 172/200 stays (86.0%, stratified patient-bootstrap 95% CI 81.0–90.5%). It retained 28/200 (14.0%, CI 9.5–19.0%). The 7,200 scenarios produced 229 newly wrong decisions, all flagged. Among 1,008 automatic scenario decisions, 36 were wrong (3.57%, CI 0–11.54%). All were scorable. No abstention counted as a correct decision.

The assessed hours were all label-negative by design. The study used the last pre-positive row for 100 eventual sepsis cases and the lower median row for 100 controls. Sixty-three first-row-positive stays were ineligible for this panel and remained in the primary evaluation. The panel measures induced false positives only. It cannot measure missed positive alerts or estimate routine review prevalence. Median range width was 3.08 probability points (quartiles 1.63–6.53). Temperature ranked first 161 times, HR 10, SBP 9, O2Sat 8, MAP 6 and respiratory rate 6, with alphabetical tie-breaking. The median batched panel took 59.94 ms.

## Gates and interpretation

The preregistration preceded all candidate comparisons. Code and results freeze b455341 records the decision to test V1 alone. The joint ledger reserved the run before observation reads, rejected competing processes and records one completion with 6,051 distinct checkpoints. Both artifact checksums matched. The scorer agreed with the pinned official function on 201 synthetic trajectories, including early, late, truncated and never-septic examples. Independent tests check hand-computed utility, cluster intervals against literal patient resampling and undefined denominators. Calibration data contributed to the original calibrator and thresholds. Device fault frequency, prospective reviewer decisions, patient benefit and external hospital performance remain unknown.

[Prospective design](EQUILIBRIUM-PROTOCOL.md) · [Development aggregates](../experiments/equilibrium/development.json) · [Frozen fingerprints](../experiments/equilibrium/freeze.json) · [All held-out comparisons](../experiments/equilibrium/heldout.json) · [Official scorer revision](https://github.com/physionetchallenges/evaluation-2019/blob/467c49b514542be7a4a0bafe40fa2c3b064dda2e/evaluate_sepsis_score.py)
