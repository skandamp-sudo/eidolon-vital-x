# Statistical interpretation

The protocol was committed at 7093367 before panel scoring. It fixes the sampling unit, exclusion lists, comparison criteria, budgets, tie rules, weights and bootstrap seed. Each scenario has one binary decision at the exact frozen threshold. Baseline mistakes, newly incorrect changes, corrections and unchanged outcomes have separate denominators. Verification neither changes the model prediction nor labels a decision correct.

The sample contains 50 ever-septic and 150 never-septic stays per fold. There were 242 development and 245 assessment hours. Each patient supplies at most one eligible hour per label. Decisions from a common patient and 36 perturbations of the same history are dependent. Each of 1,000 resamples retains all hours and scenarios for each sampled patient, stratified by ever-septic status. Both policies see the same draws. Percentile intervals exclude undefined draws and report defined counts. The primary and paired retained-error intervals had 1,000 defined draws. At zero coverage retained error is undefined. Conditional queue assignments do not incorporate re-learning a threshold, transfer to a new hospital, or a different perturbation distribution.

The fixed band learned k = 0.03382285607692178. Discrete isotonic output creates distance ties. The strict inequality uses k just above an observed development distance when inclusion is required. Exact workload ranking uses a different, predeclared hash tie-break. Equal workload does not imply equal review composition.

| Budget | Reviewed hours | Threshold-band capture | Ranked-panel capture | Random capture |
|---|---:|---:|---:|---:|
| 10% | 24 | 108/295 | 160/295 | 30/295 |
| 25% | 61 | 207/295 | 232/295 | 62/295 |

These are secondary descriptive comparisons. Neither budget tests native binary V1 at that budget. The low-budget results and the lower retained error warrant replication. A V1 crossing captures every newly incorrect decision on its own complete panel by construction. It cannot establish prospective clinical value.

Notification metrics score emitted pulses at hourly labels. Sensitivity and utility can fall when first-event recall stays constant. The challenge utility rewards a prediction each hour, so it is an incomplete measure of a notification system. Lead-time summaries condition on detected stays and exclude already-positive first rows. Rates use recorded hours divided by 24. No unmeasured review benefit or harm weighting is imputed. [Alert counts and intervals](ALERT-POLICY-RESULTS.json)

Calibration uses recorded assessment hours, ten fixed equal-width bins, upper edge 1 included, and reports all bin sizes. The calibration-in-the-large logit offset fixes the slope at one. Joint logistic intercept and slope use endpoint clipping at 10⁻⁶ and 1−10⁻⁶. Mean predicted minus observed probability is reported separately. Patient-cluster Brier and mean difference intervals condition on the enriched sampling mix. No training, recalibration or outcome-driven selection followed this experiment. [Calibration analysis](CALIBRATION-ANALYSIS.json)
