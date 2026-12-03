# Evaluation protocol (frozen) and development results

**Status: frozen on 2026-12-03, before the test partition was opened.** The test partition has not been read by any training, calibration, threshold or demonstration code. Changing anything in section 2 after the test split is opened invalidates the evaluation; a changed protocol needs a new frozen model and a new record here.

EIDOLON VITAL-X is a research prototype, not a clinically validated diagnostic system.

## 1. Development results (train and calibration partitions only)

The full machine-readable reports are in `experiments/results/`. Models were fitted on 2026-12-03 on an Intel Mac (16 GB RAM, CPU only). Split manifest SHA-256: `f87315d69cb492612aecbee817efc225b8aeb1bfed57c464ff66af6e8f3a4017`.

### 1.1 Model selection: patient-grouped 3-fold CV inside the train partition

28,235 train patients and 1,085,958 hourly rows. Hour-level metrics. The models are uncalibrated and trained with balanced class weights, so ECE and Brier here describe raw scores, not probabilities.

| Model | Fold AUROC | Mean AUROC | Fold AUPRC | Mean AUPRC |
|---|---|---|---|---|
| Logistic regression (`logistic-c4ee42bdf6e43ebe`) | 0.794 / 0.788 / 0.790 | **0.790** | 0.082 / 0.075 / 0.085 | **0.081** |
| HistGradientBoosting (`hgb-fa94417d2666aacf`) | 0.826 / 0.814 / 0.821 | **0.820** | 0.093 / 0.095 / 0.097 | **0.095** |

The positive-hour prevalence is about 1.8%, so an AUPRC near 0.09 is about five times the base rate. That is a modest result.

**Selected development model: `hgb-fa94417d2666aacf`.** It beats logistic regression on every fold in both AUROC and AUPRC. The selection used train-partition CV only. Calibration-partition metrics were not used to choose the model.

### 1.2 Calibration partition (6,050 patients, 234,037 rows, 4,183 positive hours)

| Model | Uncalibrated AUROC | AUPRC | Brier | ECE |
|---|---|---|---|---|
| Logistic regression | 0.798 | 0.085 | 0.181 | 0.358 |
| HGB (selected) | 0.835 | 0.111 | 0.107 | 0.224 |

"Uncalibrated" means the model scored calibration patients it never saw, before the isotonic calibrator was fitted. The isotonic calibrator was then fitted on these same rows. After calibration, Brier is 0.017 and ECE is 0.000, but both are **in-sample and optimistic**: they show that calibration worked mechanically, not how well it generalizes. Out-of-sample calibration is measured only on test.

### 1.3 Decision threshold and stability policy (selected model, calibration partition)

From `python -m vitalx.core.policy` (`experiments/results/hgb-fa94417d2666aacf.policy.json`):

| Policy item | Rule | Value |
|---|---|---|
| Alert threshold | Highest calibrated risk that flags ≥ 80% of label-positive hours | **0.0166358595194085** (≈ 1.66%) |
| In-sample operating point | sensitivity 0.800, specificity 0.719, PPV 0.049, flagged 29.0% of hours | (optimistic) |
| Instability margin (`instability_delta`) | 95th percentile of within-patient hour-to-hour \|Δ calibrated risk\| | **0.019253** |

Rationale for the margin: a simulated fault that moves the risk further than 95% of the model's own hour-to-hour movements is larger than ordinary variation, so the estimate deserves verification.

Known consequence: the margin is small in absolute terms. With the default 36-fault panel, many assessments are marked `verification_recommended`. Whether this margin is too strict is an open question for the evaluation (section 2.4). It must not be retuned on test.

### 1.4 Resources

| Run | Wall time | Peak RSS |
|---|---|---|
| Logistic: fit with 3-fold CV + calibrate | 185 s | 3.0 GB |
| HGB: fit with 3-fold CV + calibrate | 200 s | 2.0 GB |

### 1.5 Artifacts

Artifacts are stored locally in `models/<id>/` (gitignored). The loader verifies SHA-256 before deserializing.

| Model | `model.joblib` SHA-256 | Config hash |
|---|---|---|
| `hgb-fa94417d2666aacf` | `0977b94c2640f3d8a8f5ff9e3aff93caa4c3d8b710a4951634314af8f504aea8` | `fa94417d2666aacf` |
| `logistic-c4ee42bdf6e43ebe` | `656af6e6cc823d57af045d57c58f746b6055e920e6b45258bbd502c8e79d1b1f` | `c4ee42bdf6e43ebe` |

Both have scikit-learn 1.9.1, features `causal-v1` (82), seed 42, and isotonic calibration. Their metadata records git commit `763fe70`. The working tree at fit time also had uncommitted changes to the training CLI (reporting and calibration flags only, no change to features or estimators). Those changes are committed together with this document.

### 1.6 Deviations from RESEARCH_PROTOCOL.md

- Model selection used **3-fold** patient-grouped CV, not the 5 folds stated in the original protocol. This keeps CPU time within the hackathon budget, and the folds agree closely (AUROC range 0.012).
- No hyperparameter search: both models use the fixed defaults in `core/config.py`. "Selection" is a choice between two fixed model families.

### 1.7 Correction before the test split was opened (2026-12-03)

The first policy files stored the threshold rounded to 6 decimals (0.016636). Isotonic calibration gives many hours identical risks, and the rounding moved the cut just above a large tie. At the stored value, hour-level sensitivity on the calibration partition was 0.794, not the stated 0.800. The policy now stores the exact threshold, and both policies were re-derived from the same development data. No test data was involved; the dry run in 1.8 reproduces the stated operating point.

### 1.8 Runner dry run (calibration partition, not a performance estimate)

`python -m vitalx.evidence.evaluate --model-id hgb-fa94417d2666aacf --split calibration --no-intervals` took 8 s and 1.0 GB. The threshold and calibrator were fitted on these patients, so these numbers check the runner and describe the policy; they are optimistic.

| Subset | Patients | Hourly sensitivity / specificity | Septic flagged before onset | Non-septic flagged hours per 24 h |
|---|---|---|---|---|
| All | 6,050 | 0.800 / 0.719 | 0.957 | 5.56 |
| Hospital A | 3,050 | 0.815 / 0.657 | 0.974 | 6.95 |
| Hospital B | 3,000 | 0.776 / 0.783 | 0.930 | 4.18 |
| Excluding positive from hour 1 (65 patients) | 5,985 | 0.792 / 0.719 | 0.955 | 5.56 |

At this threshold, about 5.6 of every 24 hours raise an alert in a patient who never develops sepsis. That is a heavy alarm burden, and the test results should be read with it in mind.

## 2. Frozen test protocol

### 2.1 What is evaluated

- Model `hgb-fa94417d2666aacf` (artifact SHA-256 above) with its calibrator.
- Threshold 0.0166358595194085 (stored unrounded) and instability margin 0.019253, as recorded above.
- Logistic regression `logistic-c4ee42bdf6e43ebe` is reported as a comparison baseline at its own calibration-derived threshold, computed the same way before test was opened: threshold **0.011307014152407646** and instability margin 0.011931. The in-sample operating point is sensitivity 0.813, specificity 0.618 and PPV 0.037. Sensitivity overshoots 0.80 because isotonic outputs have ties.

### 2.2 How

- One run per model of `python -m vitalx.evidence.evaluate --model-id <id> --split test --i-understand-this-uses-the-test-set` on the 6,051 test patients. The runner refuses without the flag, refuses a second run (the result file `experiments/results/<id>.test.json` is the lock), and refuses until `vitalx.evidence.utility` (utility score and bootstrap, Jeevan's phase 2) exists, so the run is never partial.
- No model, feature, threshold, calibrator or fault-panel change after the run.

### 2.3 Metrics reported (all of them, whatever they show)

1. Hour-level AUROC, AUPRC, Brier and ECE (10 bins), with 95% patient-level bootstrap intervals (1,000 resamples, seed 42).
2. At the frozen threshold: sensitivity, specificity, PPV and flagged-hour fraction.
3. PhysioNet 2019 normalized utility score.
4. Per hospital (A, B) and overall.
5. With and without the 370 patients who are label-positive from hour 1.
6. Patient-level: the fraction of sepsis patients flagged at least once before t_sepsis, and the false-alarm rate per 24 h in non-sepsis patients.

### 2.4 Stability evaluation (secondary, exploratory)

- On a fixed, seeded sample of 200 test patients (100 label-positive), with one assessed hour per patient chosen by rule before the test split is opened (the last hour before the first positive label, or the median hour for negatives), run the default 36-fault panel.
- Report the verdict distribution, the empirical range width, and the per-measurement ranking frequency.
- These results describe the model's sensitivity to simulated faults. They are not clinical validation, and the range is not a confidence interval.

## 3. Statements we will not make

- No claim of clinical performance or safety.
- No calibration claim from in-sample calibration metrics.
- No comparison with challenge leaderboard entries: the official hidden test set is not available.
