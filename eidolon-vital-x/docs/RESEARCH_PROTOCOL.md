# Research protocol

EIDOLON VITAL-X is a research and clinical decision-support prototype. **It is not a clinically validated diagnostic system.**

## Question

Can an early sepsis prediction system identify when its predictions become unreliable under plausible medical measurement failures, and communicate that instability transparently?

## Positioning

Prior work already addresses early sepsis prediction with uncertainty or with missing and unreliable inputs. This includes COMPOSER (Shashikumar et al., 2021: a conformal "indeterminate" outcome for out-of-distribution inputs) and SepsisLab (Zhang et al., 2024: uncertainty from missing observations and active measurement suggestion). We do not claim global novelty. Our differentiation is **measurement-level risk sensitivity analysis under explicitly defined, simulated sensor faults**, reported per measurement.

## Data and labels

- PhysioNet/CinC Challenge 2019 v1.0.0, training sets A and B. See [DATASET.md](DATASET.md).
- `SepsisLabel` is used **as published**. For sepsis patients it is 1 when t ≥ t_sepsis − 6 h, so it already encodes the 6-hour early-prediction horizon. It is never shifted again.
- The challenge utility score rewards predictions from 12 h before to 3 h after t_sepsis. We will report it alongside standard metrics.

## Partitions (fixed before any training)

| Partition | Share | Used for |
|---|---|---|
| train | 70% | Fitting models and preprocessing. Model selection by patient-grouped 5-fold cross-validation **inside train only**. |
| calibration | 15% | Fitting the probability calibrator and choosing alert thresholds. Never used for fitting or selecting models. |
| test | 15% | Final evaluation, run once per frozen model. Never used for tuning, thresholds or calibration. |

- Split unit is the patient (seed 42), stratified by hospital × patient-level sepsis status.
- `split_manifest.csv` is deterministic and its SHA-256 is recorded in `dataset_summary.json`. Zero overlap is verified on every build.

## Leakage rules

1. Model inputs exclude `SepsisLabel`, `patient_id` and `hospital` (see `data.features.PREDICTORS`).
2. A prediction at hour t uses only that patient's rows with ICULOS ≤ t (`observed_history`).
3. Imputation, scaling and any other learned preprocessing are fitted on train only.
4. Test results are never used to choose models, features, thresholds or fault parameters.
5. Hospital is not a predictor. We also report results per hospital to expose site shift.

## VITAL Risk Stability Engine (proposed, not built)

For a patient history X at hour t:

1. Compute the baseline risk p₀ = f(X).
2. Generate deterministic, documented fault scenarios: dropout, staleness (value carried forward), unit or scale error, drift, spike, and implausible substitution. Each has explicit parameters and a clinical rationale.
3. Recompute risk pᵢ = f(Xᵢ) for each scenario.
4. Report the **empirical prediction range** [min pᵢ, max pᵢ] over the scenarios tested.
5. Rank measurements by how much risk instability their faults cause.
6. Flag threshold crossings, where some scenarios fall on the other side of the alert threshold.
7. Report "stable under tested scenarios" or "verification recommended".

The empirical range is a **sensitivity analysis over the chosen scenarios. It is not a confidence interval** and carries no coverage guarantee. An uncertain or missing prediction must never suppress clinical review or imply that a patient is safe: instability always leads to "verify", never to "low risk".

## Planned evaluation

Baselines: a last-observation logistic regression and gradient-boosted trees on summary features. Reported on the test split, overall and per hospital:

- AUROC
- AUPRC
- Calibration (reliability curve, Brier score, ECE)
- Challenge utility score
- Robustness under each fault family: risk change, flip rate, and whether the stability flag catches the failure

Confidence intervals for metrics will come from patient-level bootstrap.
