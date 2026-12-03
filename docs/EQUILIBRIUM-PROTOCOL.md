# Equilibrium 1.0 · prospective addendum

Baseline 37f26333ecee833785cbfc29174ffc1261a7aa2c. Keep both models, calibration, thresholds, deployment and the 24-stay Omega experiment intact. All new policies are offline review decisions. Every original alert stays visible.

## Development comparison

Exclude the 24 prepared stays. Sort remaining calibration patients by ascending SHA-256 of UTF-8 "eq1-sample/" followed by full patient ID and take the first 600. This deterministic uniform design samples both hospitals without enriching for events. Use zero-based row int(SHA-256("eq1-hour/"+ID),16) modulo row count. Supply only the observed prefix to predictors and Guard. Give the existing 36 scenarios equal weight. Report hospital mix, ever-septic stays and positive assessment hours. Artificial faults have no established clinical prevalence.

| Offline rule | Review condition |
|---|---|
| A · V1 | Any crossing or baseline-inclusive spread at least the frozen margin. |
| B · Crossing | Any fault changes the baseline alert decision. |
| C · Observed integrity | A crossing occurs on a channel with an observed default structural Guard flag at the assessed hour on original measurements. |
| D10, D25 · Ranked | Review the first floor(10% or 25% of cohort size) sorted by descending crossing count, descending spread, then ascending sample hash. This is a retrospective batch queue. |

Unavailable predictions require verification under every rule and take priority over budgets. Report unscorable counts. Report requests, coverage, newly wrong fault decisions captured and missed, retained fault errors per retained scorable decision, median panel cost and rule execution cost. Newly wrong means correct clean decision followed by incorrect perturbed decision. Review gives no correctness credit. Admission requires burden at least 10 absolute percentage points below A, at least 95% induced-error capture with a patient-bootstrap 95% lower bound of 90%, and retained error at most 2 percentage points above A. Undefined criteria fail. Select the qualifying candidate with lowest burden, ties in order B, C, D10, D25. Freeze selection before held-out access. B captures newly wrong decisions by construction in a complete binary panel. Already-wrong clean decisions can persist.

## Independent evaluation

Use both frozen models and all 6,051 test patients for endpoints in frozen protocol §2.3. Resample whole stays with replacement 1,000 times (NumPy default_rng seed 42), two-sided percentile intervals. Use average precision. AUROC requires both classes, AP requires a positive, zero-denominator rates and normalized utility are null. Report defined draw counts.

For §2.4 take 100 eligible septic and 100 nonseptic stays in sample-hash order within stratum. Exclude septic stays with no pre-positive recorded hour from this secondary endpoint only. For negatives take the lower middle recorded row. For positives take the last row before the first positive label. Report exclusions and endpoint imbalance. Compare V1 and the frozen eligible alternative only, including retained errors, capture, burden, widths and frequency of top-ranked measurements (ties alphabetically). Resample the balanced sample within strata and the development sample as a whole. Ranked-policy uncertainty conditions on the evaluated queue.

Verify protocol, code, model, policy and inventory hashes before test access. Reserve one joint run in a persistent private ledger before opening observations. An exclusive process lock covers reads and publication. Resume only the same identity, skipping committed patients. Refuse repeat access after completion. Stop on scientific discrepancies and retain the ledger. Publish aggregates only.
