# EIDOLON VITAL-X

![EIDOLON VITAL-X · SYNAPSE edition. Living clinical intelligence. Beyond prediction. Towards reliability.](docs/showcase/synapse.svg)

**Would the same sepsis alert fire if one sensor read low?** At hour 48 of a synthetic ICU stay, VITAL-X estimates **3.707%** risk. A temperature under-read at an earlier hour lowers that estimate to **1.113%**, across the frozen **1.664%** alert threshold. The console lets you find the reading, change it on a copy and inspect both predictions.

[**Open the live judge console**](https://eidolon-vital-x.vercel.app/) · [Watch the eight-second investigation](docs/design/synapse/investigation.webm) · [Local Data Studio](docs/LIVEWIRE.md) · [Reproduce the signature](#signature-experiment) · [Read the independent results](#scientific-results)

![Python 3.12](https://img.shields.io/badge/Python-3.12-26495f) ![FastAPI 0.165.0](https://img.shields.io/badge/FastAPI-0.165.0-16665f) ![React 19.3.1](https://img.shields.io/badge/React-19.3.1-265a73) ![TypeScript 7.0.2](https://img.shields.io/badge/TypeScript-7.0.2-305680) ![scikit-learn 1.9.1](https://img.shields.io/badge/scikit--learn-1.9.1-765341)

![Research prototype](https://img.shields.io/badge/status-research_prototype-705479) ![Local backend snapshot, 149 tests passed](https://img.shields.io/badge/local_pytest-149_passed-226951) ![Current edition SYNAPSE](https://img.shields.io/badge/edition-SYNAPSE-364860)

> **Research use only.** VITAL-X has no clinical diagnostic validation. The public console uses synthetic patients. Evidence displays previously computed study aggregates. A judge pass unlocks live inference. Visitors can view the labeled recording without a pass.

| Explore | Investigate | Operate |
|---|---|---|
| [Abstract and problem](#abstract-and-problem) | [Dataset and methods](#dataset-and-methods) | [Local installation](#local-installation) |
| [Approach and related work](#approach-and-related-work) | [Stability mathematics](#stability-mathematics) | [Research API](#research-api) |
| [Interactive showcase](#interactive-showcase) | [Scientific results](#scientific-results) | [Cloud, security and privacy](#cloud-security-and-privacy) |
| [Signature experiment](#signature-experiment) | [Architecture](#architecture) | [Engineering verification](#engineering-verification) |
| [Team and event](#team-and-event) | [Limitations and future work](#limitations-and-future-work) | [Stack and repository](#stack-and-repository) · [Documentation](#documentation-and-reproducibility) |

## Abstract and problem

Sepsis is life-threatening organ dysfunction arising from the body's response to infection. Early recognition matters, yet the signals available at an ICU bedside arrive irregularly. A blank temperature cell, a monitor repeating its last value and a gradually drifting pressure signal each carry different information. A plausible number can be corrupted. An estimate below an alert threshold can then offer false reassurance. [WHO sepsis fact sheet](https://www.who.int/news-room/fact-sheets/detail/sepsis) · [PhysioNet/CinC 2019 challenge](https://physionet.org/content/challenge-2019/1.0.0/)

VITAL-X asks how much one hourly prediction depends on the integrity of its inputs. It replays the recorded history, inspects signals for observable integrity problems and runs a calibrated model on independent copies subjected to controlled faults. A stability policy identifies assessments where measurement verification is warranted. The research contribution includes a testable measurement-level question, an interactive means of investigating it and a measured cost for acting on it. A model can rank positive hours well across a cohort while a particular decision changes under a modest perturbation. Clinical benefit, bedside fault frequencies and the effect of human review remain unmeasured.

## Approach and related work

| Component | Input → output | What the investigator learns |
|---|---|---|
| **VITAL CORE** | History through the selected hour → causal features → calibrated sepsis-label estimate | Where the recorded estimate sits relative to the experimental alert threshold. |
| **VITAL GUARD** | Recorded measurements → channel- and hour-specific integrity flags | Which reading was missing, repeated, implausible or changed abruptly. A flag describes an observation and cannot establish sensor failure. |
| **Risk Stability Engine** | Copies of the same history → fault-specific estimates, range, ranking and verdict | Which measurements can move the decision, and how far. The recorded history and its alert remain available for inspection. |
| **SYNAPSE** | Shared patient, hour and measurement → synchronized replay, anatomy, heatmap and Lab | How an unusual value in one view relates to an estimate in another. Pinned scenarios preserve the model, hour and fault parameters. |

Uncertainty-aware sepsis systems already exist. COMPOSER uses conformal methods to identify unfamiliar inputs and can return an indeterminate prediction. Moor and colleagues used a Gaussian-process adapter for irregularly sampled ICU measurements. VITAL-X poses a different experiment for a fixed patient-hour: change one measured channel in a specified way, run the same model and inspect the threshold decision. Its spatial display indexes *computed scenarios*. The perturbations concern recorded inputs and establish no causal effect on a patient. [Shashikumar et al., *npj Digital Medicine*](https://www.nature.com/articles/s41746-021-00504-6) · [Moor et al., MLHC](https://proceedings.mlr.press/v106/moor19a.html)

## Interactive showcase

These images were captured on the hosted SYNAPSE build using synthetic inputs and aggregate evidence. Open an image at full size to read the plotted values. The investigation works in daylight and dark PRISM themes.

![Overview in daylight, showing system status, signal selection and the synthetic investigation](docs/showcase/overview.jpg)

| Workspace | Inspect it |
|---|---|
| **Overview** | Select a signal orbit, check API and model readiness, then follow the current prediction into its measurements. |
| **Monitor** | Rotate the illustrative 3D atlas, select a measurement location and scrub the hourly replay. The charts distinguish an absent reading from a measured zero. |
| **Guard** | Select an event on the channel-by-hour heatmap. Inspect its time, source and recent signal history. |
| **Core** | Trace the feature pipeline and inspect model families, training folds, calibration and artifact provenance. |
| **Lab** | Apply a single fault or explore the 36-scenario Risk Multiverse. Select by measurement or fault, compare three pinned scores and move through time. A numeric matrix supports keyboard inspection. |
| **Evidence** | Select a metric and inspect its cohort, denominator, uncertainty interval and frozen source. Compare review workload with coverage. |
| **Judge Experience** | Enter the nine-stage full-screen walkthrough from Overview. Its replay, signature experiment and evidence inspectors use the same state and services. Escape returns to the console. |

| Monitor · illustrative anatomy | Guard · recorded integrity |
|---|---|
| ![Dark Monitor displaying synthetic anatomy and replay controls](docs/showcase/monitor.jpg) | ![Dark Guard workspace with a channel-by-hour integrity heatmap](docs/showcase/guard.jpg) |
| **Core · model provenance** | **Lab · fault landscape** |
| ![Core model pipeline in the daylight theme](docs/showcase/core.jpg) | ![Lab spatial risk landscape with individual fault inspection](docs/showcase/lab.jpg) |
| **Evidence · held-out utility** | **Judge Experience · opening stage** |
| ![Metric inspector for the published utility estimate](docs/showcase/evidence.jpg) | ![First of nine stages in the judge walkthrough](docs/showcase/judge.jpg) |

## Signature experiment

1. Open **Lab → Signature experiment**. The preset selects **SYN-002, Gradual deterioration**, and scores hour **48**.
2. Choose **Apply temperature under-read**. From hour **43**, observed temperature values on the copy are multiplied by **0.85**. At hour **45**, **38.40 °C** becomes **32.64 °C**. Temperature is missing in both histories at hour 48. The earlier observation still contributes to the causal features.
3. Compare the altered estimate with the recorded estimate and threshold. Choose **Explore all 36 faults**. At hour 48, select **Under-read** and pin **Temperature**, **Heart rate** and **Respiration** in turn.

| Before applying the fault | After the model scores the copy |
|---|---|
| ![Recorded risk and temperature before the synthetic fault](docs/showcase/signature-before.jpg) | ![Temperature under-read changes the risk and crosses the threshold](docs/showcase/signature-after.jpg) |

| Hour 48, same model and patient | Risk | Individual verdict |
|---|---:|---|
| Recorded baseline | 3.707% | Above threshold |
| Temperature ×0.85 | 1.113% | Crosses downward, verify |
| Heart rate ×0.85 | 3.388% | Stays above, stable under this fault |
| Respiratory rate ×0.85 | 2.285% | Stays above, stable under this fault |
| Entire 36-scenario panel | 1.113%–4.259% | Verification recommended |

Only the temperature under-read takes the estimate below 1.663586% among these three comparisons. The other two move it by less than the frozen stability margin. Each comparison alters one channel on a separate copy.

![Three individually scored, pinned scenarios for the same synthetic patient-hour](docs/showcase/comparison.jpg)

## Architecture

The interactive service scores synthetic or prepared histories. The offline evaluation writes sealed aggregates, which Evidence reads separately. The cloud service has a narrower input surface than the operator's local API.

```mermaid
flowchart LR
    UI["SYNAPSE console"] --> API["FastAPI"]
    API --> R["Replay through selected hour"]
    R --> G["GUARD integrity flags"]
    R --> F["Bounded fault copies"]
    R --> M["CORE calibrated model"]
    F --> M
    M --> S["Risk range and threshold verdict"]
    G --> UI
    S --> UI
    E["Sealed study aggregates"] --> V["Evidence workspace"]
```

![System architecture from the browser to the scoring and integrity services](docs/showcase/system.svg)

<details>
<summary><strong>Five subsystem diagrams and their implementation entry points</strong></summary>

**Training and evaluation.** All hours of each patient stay together during splitting and cross-validation. [Model pipeline](backend/src/vitalx/core/models.py) · [Freeze manifest](experiments/equilibrium/freeze.json)

![Patient split, grouped training, calibration, freeze and independent evaluation](docs/showcase/training.svg)

**Risk Stability Engine.** Each fault starts from the original prefix. [Simulator](backend/src/vitalx/lab/faults.py) · [Decision rule](backend/src/vitalx/lab/stability.py)

![Original prefix and separate copies flow through the same model into a verdict](docs/showcase/stability.svg)

**Frontend state.** AppState owns the active patient and timeline. The investigation state tracks selected signals, scenario family, camera parameters and pins. [AppState](frontend/src/state/AppState.tsx) · [Investigation state](frontend/src/state/investigation.ts)

![Shared model, patient, hour and measurement connect the views and pinned results](docs/showcase/state.svg)

**Replay and integrity.** Inspectors distinguish flags found on recorded values from flags introduced by a simulation. [Replay API](backend/src/vitalx/api/predict.py) · [Guard](backend/src/vitalx/guard)

![Select a stay, compute its history and inspect the events through replay](docs/showcase/replay.svg)

**Cloud deployment.** The browser calls one same-origin relay. Railway verifies both credentials before serving protected research routes. [Relay](frontend/api/relay.mjs) · [Cloud router](backend/src/vitalx/api/cloud.py)

![Browser, Vercel relay, restricted Railway service and private model volume](docs/showcase/cloud.svg)

</details>

## Dataset and methods

The public PhysioNet/CinC 2019 training release contains ICU time series from two hospitals. VITAL-X verified 40,336 files, representing **40,336 stays and 1,552,210 hourly observations**. Of those hours, 27,916 have a positive label (1.80%). The published label starts six hours before inferred sepsis onset and stays positive. It is used as supplied. The prediction target is that shifted hourly label. [Official dataset](https://physionet.org/content/challenge-2019/1.0.0/) · [Acquisition, licensing notes and validation](docs/DATASET.md)

| Partition | Patients | Hourly rows | Role |
|---|---:|---:|---|
| Training | 28,235 | 1,085,958 | Fit models and select the family using three patient-grouped folds |
| Calibration | 6,050 | 234,037 | Fit isotonic mapping, derive thresholds and explore review policies |
| Internal holdout | 6,051 | 232,215 | One reserved evaluation after the protocol and policies were frozen |

The split uses seed 42 and stratifies by hospital and ever-septic status. Patient overlap is zero. For a selected hour, the 82-feature **causal-v1** representation uses the last observed measurement, elapsed time since observation, trailing six-row vital means and recorded administrative fields. Features respect patient boundaries. Future observations, outcome labels, patient ID and hospital are excluded from predictors. Logistic regression uses training-fitted median imputation, missingness indicators and scaling. Histogram gradient boosting (HGB) handles missing values natively. Both learners use balanced class weights. [Causal features](backend/src/vitalx/core/features.py) · [Estimators](backend/src/vitalx/core/models.py) · [Aggregate partition manifest and evidence](backend/cloud/aggregates.json)

HGB outperformed logistic regression on both ranking metrics in all three training folds. Its frozen estimator uses up to 200 iterations, 31 leaf nodes and a learning rate of 0.1. An isotonic map converts its raw scores to calibrated estimates. On calibration data, the highest threshold attaining at least 80% positive-hour sensitivity was **0.0166358595194085**. The 95th percentile of within-patient absolute hour-to-hour score changes set the stability margin to **0.019253**. Calibration and threshold selection reused the same partition. [Frozen development protocol](docs/EVALUATION_PROTOCOL.md) · [Operating policy](experiments/results/hgb-fa94417d2666aacf.policy.json)

## Stability mathematics

Let $X_{1:t}$ be one patient's recorded history through hour $t$, and $f_\theta$ the frozen calibrated scoring pipeline. Transformation $T_i$ changes one measurement on a copy of that prefix. Six channels (temperature, heart rate, respiration, oxygen saturation, systolic pressure and mean arterial pressure) each receive six templates covering dropout, stale, under-read, over-read, drift and spike.

$$
R_0=f_\theta(X_{1:t}), \qquad R_i=f_\theta(T_i(X_{1:t})).
$$

The engine includes the recorded baseline in the finite set $S$ of returned estimates. It computes $L=\min S$, $U=\max S$ and $\Delta R=U-L$. A threshold crossing occurs exactly when $L<\tau\le U$. V1 requests verification for a crossing, a spread **at least** the frozen margin, or any unscorable scenario with a finite baseline. An unscorable baseline produces `risk_unavailable`. Measurements are ranked by their largest finite absolute change from baseline. The range describes the specific faults tested. Statistical confidence intervals below come from resampling patients. [Executable decision rule](backend/src/vitalx/lab/stability.py)

## Scientific results

### Model development and calibration

Each CV row is an unweighted mean over three patient-grouped training folds. AUPRC here uses average precision. AUROC measures how often a positive hour ranks above a negative hour (with ties accounted for). Accuracy instead counts correct decisions at a particular threshold. In a cohort with only about 1.8% positive hours, precision and alert burden give essential context.

| Model / scoring stage | AUROC | Average precision | Brier | ECE (10 bins) |
|---|---:|---:|---:|---:|
| Logistic · training CV, raw | 0.7905 | 0.0805 | 0.1759 | 0.3515 |
| HGB · training CV, raw | 0.8201 | 0.0950 | 0.0898 | 0.1933 |
| Logistic · calibration, raw | 0.7982 | 0.0847 | 0.1812 | 0.3580 |
| HGB · calibration, raw | 0.8354 | 0.1109 | 0.1074 | 0.2242 |
| Logistic · calibration, isotonic in-sample | 0.7995 | 0.0848 | 0.0168 | 0.0000 |
| HGB · calibration, isotonic in-sample | 0.8367 | 0.1084 | 0.0166 | 0.0000 |

Zero ECE on the isotonic fitting data is an optimistic in-sample result. For the final scoring thresholds, calibration sensitivity / specificity / precision were **81.28% / 61.81% / 3.73%** for logistic and **80.01% / 71.94% / 4.93%** for HGB. HGB flagged **5.56 hours per 24** among never-positive calibration stays in the full-trajectory dry run. CV did not define a frozen operating point. [Fold and calibration reports](experiments/results) · [Calibration dry run](experiments/results/hgb-fa94417d2666aacf.calibration-dryrun.json)

### Independent internal holdout

All 6,051 reserved patients contributed all 232,215 hours, including 4,203 positive hours. Both frozen models were evaluated at their own frozen thresholds. Parentheses give 95% percentile intervals from 1,000 whole-patient bootstrap draws. Sampling whole stays preserves within-patient hour dependence. The normalized PhysioNet utility rewards correctly timed alerts and penalizes false or late decisions. The implementation matched the pinned official reference on 201 synthetic trajectories.

| Overall metric | Logistic regression | HGB |
|---|---:|---:|
| AUROC | 0.7933 (0.7752–0.8110) | 0.8322 (0.8149–0.8492) |
| Average precision | 0.0841 (0.0731–0.0991) | 0.1054 (0.0915–0.1237) |
| Brier score | 0.0171 (0.0157–0.0186) | 0.0169 (0.0154–0.0183) |
| ECE, 10 equal-width bins | 0.0008 (0.0002–0.0025) | 0.0011 (0.0003–0.0028) |
| Normalized PhysioNet utility | 0.2140 (0.1499–0.2712) | 0.3515 (0.3039–0.3957) |
| Sensitivity | 80.42% | 78.28% |
| Specificity | 62.26% | 72.58% |
| Precision (PPV) | 3.78% | 5.00% |
| F1, derived from published precision and recall | 7.22% | 9.40% |
| Fraction of hours alerted | 38.51% | 28.34% |

Threshold rows report point estimates. The sealed report supplies intervals for the five metrics above them. HGB alerted before inferred onset in 95.68% of ever-septic stays, yet 69.60% of never-septic stays also had an alert. Only 5.00% of alerted hours were positive. The study uses an internal partition of the public dataset. The official challenge's hidden leaderboard cohort was separate. [Complete estimates by hospital and first-hour label](experiments/equilibrium/heldout.json) · [Reference-verified utility and evaluation design](docs/EQUILIBRIUM-RESULTS.md)

<details>
<summary><strong>Held-out outcomes by hospital and first recorded label</strong></summary>

Intervals use whole-patient bootstrap draws within each reported subset. The first-row exclusion removes left-censored positive stays. Both hospitals contributed to model development.

| Model / subset | Patients | AUROC (95% CI) | Average precision (95% CI) | Utility (95% CI) | Sens. / spec. / PPV |
|---|---:|---|---|---|---|
| Logistic / all excluding hour-one positives | 5,988 | 0.815 (0.796–0.834) | 0.087 (0.074–0.105) | 0.166 (0.098–0.230) | 83.32% / 62.26% / 3.43% |
| Logistic / A | 3,051 | 0.777 (0.752–0.801) | 0.085 (0.072–0.103) | 0.241 (0.165–0.310) | 83.78% / 53.91% / 3.87% |
| Logistic / A excluding hour-one positives | 3,021 | 0.791 (0.764–0.817) | 0.086 (0.072–0.106) | 0.194 (0.107–0.267) | 84.76% / 53.91% / 3.53% |
| Logistic / B | 3,000 | 0.805 (0.775–0.832) | 0.086 (0.064–0.119) | 0.171 (0.058–0.249) | 75.09% / 70.96% / 3.63% |
| Logistic / B excluding hour-one positives | 2,967 | 0.837 (0.807–0.865) | 0.093 (0.072–0.135) | 0.120 (-0.010–0.220) | 80.85% / 70.96% / 3.25% |
| HGB / all excluding hour-one positives | 5,988 | 0.833 (0.816–0.852) | 0.104 (0.089–0.124) | 0.298 (0.242–0.348) | 78.11% / 72.58% / 4.38% |
| HGB / A | 3,051 | 0.802 (0.780–0.825) | 0.099 (0.083–0.123) | 0.344 (0.285–0.400) | 78.73% / 65.70% / 4.84% |
| HGB / A excluding hour-one positives | 3,021 | 0.802 (0.777–0.827) | 0.098 (0.082–0.120) | 0.299 (0.227–0.363) | 78.20% / 65.70% / 4.35% |
| HGB / B | 3,000 | 0.861 (0.837–0.885) | 0.121 (0.097–0.154) | 0.363 (0.279–0.426) | 77.55% / 79.73% / 5.28% |
| HGB / B excluding hour-one positives | 2,967 | 0.864 (0.836–0.889) | 0.119 (0.094–0.160) | 0.296 (0.200–0.374) | 77.95% / 79.73% / 4.43% |

The joint aggregate also supplies subgroup Brier scores, calibration error, timing outcomes and defined-draw counts. [All subgroup endpoints](experiments/equilibrium/heldout.json)

</details>

### Fault robustness and the cost of verification

**Exploratory calibration, 24 selected stays.** At each stay's final hour, 36 faults produced **864 simulated decisions**. Of 37 changed alerts, 34 became wrong and three became correct relative to the hourly label. V1 flagged all 34 newly wrong decisions because a crossing itself triggers review. It requested review for **23 of 24 stays**, leaving **4.17% automatic coverage**. The 36 automatically retained decisions all came from one negative stay. There is no defined positive-class recall or AUROC in that retained subset. The selected cohort was enriched for sepsis and does not estimate routine workload.

<details>
<summary>Matched last-hour calibration results</summary>

| Input | Decisions | TN / FP / FN / TP | AUROC | AUPRC | Sensitivity | Specificity | PPV | F1 | Brier | ECE |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Recorded, logistic | 24 | 8 / 4 / 0 / 12 | .882 | .873 | 1 | .667 | .750 | .857 | .433 | .455 |
| Recorded, HGB | 24 | 10 / 2 / 0 / 12 | .955 | .953 | 1 | .833 | .857 | .923 | .439 | .464 |
| Corrupted, HGB | 864 | 337 / 95 / 8 / 424 | .949 | .945 | .981 | .780 | .817 | .892 | .436 | .461 |
| Automatic after verification policy | 36 | 36 / 0 / 0 / 0 | — | — | — | 1 | — | — | — | — |

A dash means undefined or unreported in the source. Repeated simulations of one person remain one patient for uncertainty estimation. [Original study and denominators](EVALUATION-RESULTS.md)

</details>

**Development comparison, 600 further calibration stays.** These randomly sampled stays excluded the original 24. The prespecified selection rule required at least 10 percentage points less review, at least 95% capture of induced errors (95% lower bound at least 90%) and at most two points more error among retained decisions. Rows below use 21,600 perturbations. Review and automatic coverage count stays. Retained error counts decisions among retained scenarios.

| Rule | Requests / 600 | Automatic coverage (95% CI) | Newly wrong flagged / missed | Retained errors / decisions | Retained error (95% CI) | Rule time for 600 stays |
|---|---:|---:|---:|---:|---:|---:|
| V1 | 449 | 25.17% (21.83–28.50%) | 772 / 0 | 324 / 5436 | 5.96% (2.58–10.12%) | 0.063 ms |
| Crossing | 367 | 38.83% (35.00–43.17%) | 772 / 0 | 2844 / 8388 | 33.91% (27.83–39.92%) | 0.038 ms |
| Crossing on an observed flagged channel | 210 | 65.00% (61.00–68.84%) | 391 / 381 | 4220 / 14040 | 30.06% (25.96–34.01%) | 0.041 ms |
| Ranked 10% | 60 | 90.00% (87.67–92.33%) | 324 / 448 | 4242 / 19440 | 21.82% (18.57–25.16%) | 0.946 ms |
| Ranked 25% | 150 | 75.00% (71.66–78.50%) | 510 / 262 | 3456 / 16200 | 21.33% (17.77–25.10%) | 0.154 ms |

Crossing-only saved 82 reviews but increased retained error from **5.96% to 33.91%**. A wrong baseline can stay wrong under every perturbation. The integrity-aware and budgeted rules missed induced errors as well. **No candidate qualified. Only V1 advanced to the holdout.** Rule timings exclude generating and scoring the shared panel. Human review time was never observed. [Prespecified policy definitions](docs/EQUILIBRIUM-PROTOCOL.md) · [Development aggregates](experiments/equilibrium/development.json)

**Independent fault sample, 200 stays.** Each panel used one deterministically selected hour and all 36 faults. All selected hours were label-negative by design, including the last pre-positive hour in eligible eventual sepsis cases.

| V1 on 7,200 scenarios | Independent estimate | 95% stratified patient-bootstrap interval |
|---|---:|---:|
| Verification requests | 172/200 stays (86.0%) | 81.0–90.5% |
| Automatic coverage | 28/200 stays (14.0%) | 9.5–19.0% |
| Newly wrong decisions flagged / missed | 229 / 0 | 100–100% for capture under this design |
| Errors among retained decisions | 36/1,008 (3.57%) | 0–11.54% |

Review requests earned no correctness credit. This sample measures fault-induced false positives. It cannot estimate induced missed positive alerts. The primary evaluation above still includes the 63 first-row-positive stays excluded from this fault panel. [Sealed secondary aggregate](experiments/equilibrium/heldout.json)

## Stack and repository

| Layer | Implementation |
|---|---|
| Research API | Python **3.12**, FastAPI **0.165.0**, Uvicorn **0.55.0**, Pydantic request models |
| Numeric and model code | NumPy **2.5.5**, pandas **3.1.2**, scikit-learn **1.9.1**, CPU inference |
| Frontend | React **19.3.1**, TypeScript **7.0.2**, Vite **8.4.1**, Tailwind CSS **4.3.5**, SVG charts and interactive illustrations, canvas/WebGL anatomy and WebGL2 capability detection in Lab |
| Verification | pytest, Ruff, mypy, TypeScript build, Oxlint, Node relay test and Chrome browser walkthrough |
| Hosting | Vercel frontend and server-side relay, Railway single-worker API and private mounted volume |

**SYNAPSE** is the current interface edition. The Python package declares `0.0.1`. GitHub had no published release at this documentation checkpoint. The test badge records a local run. [Backend manifest](backend/pyproject.toml) · [Frontend manifest](frontend/package.json)

<details>
<summary><strong>Tracked repository layout</strong></summary>

```text
backend/
  src/vitalx/
    api/              Local FastAPI routes and separate restricted cloud entry point
    core/             Causal features, classifiers, calibration, artifacts and policy
    data/             Acquisition, schema, cohort construction and patient splits
    guard/            Measurement integrity rules and flags
    lab/              Synthetic stays, fault transforms and risk stability
    evidence/         Scientific evaluation, utility and uncertainty
    contracts.py      Shared types for models, scenarios and verdicts
  tests/              Fixtures, boundary checks and regression tests
  cloud/              Aggregate evidence snapshot and model-file pins
  Procfile            Railway web entry point
  railway.toml        Build, readiness and worker configuration
frontend/
  api/relay.mjs       Vercel server-side judge relay
  src/
    api/              Typed client and judge access
    charts/           Research plots
    components/       Interface, controls and shared visual components
    state/            Patient, replay and investigation context
    workspaces/       Overview, Monitor, Guard, Core, Lab, Evidence and Judge
  vercel.json         Hosting and response headers
experiments/
  results/            Model development reports, policies and aggregate test reports
  equilibrium/        Frozen evaluation inputs, development and held-out aggregates
scripts/              Offline preparation and evaluation entry points
docs/
  design/             Versioned visual evidence, recording and interaction notes
  showcase/           README banner, subsystem diagrams and hosted screenshots
  collaboration/      Contributor assignments and integration records
  submission/         Offline presentation
```

Private raw records, processed observations, patient checkpoints and serialized models are excluded from Git. The diagrams and gallery are portable repository assets.

</details>

## Local installation

### LIVEWIRE Data Studio

On the prepared judge machine, open **http://127.0.0.1:4174/#/studio**. Search 96 approved calibration histories, drop a matching PSV or CSV, or construct a synthetic history across all 40 input fields. Preview missing measurements and their units before scoring with the frozen calibrated model. The active history follows you through Overview, Monitor, Guard and the temporal fault landscape. Local processing is opt-in. The cloud edition remains restricted to its built-in synthetic cases. [Operator setup, screenshots and file formats](docs/LIVEWIRE.md)

### Fresh clone

Use Git, **CPython 3.12**, **uv**, npm and **Node 22.12+** on a supported Node major (the Vite lock also supports 20.19.x and later 20.x). From a new directory:

```sh
git clone https://github.com/skandamp-sudo/eidolon-vital-x.git
cd eidolon-vital-x
(cd backend && uv sync --frozen --python 3.12)
(cd frontend && npm ci)
(cd backend && uv run --frozen pytest -q)
(cd frontend && npm run build && npm run lint && node --test relay.test.mjs)
```

A fresh clone can run fixture tests and build the interface. For real inference, including synthetic replay, obtain the **trusted original** `model.joblib`, `metadata.json` and `policy.json` from the project operator. Place them in `models/hgb-fa94417d2666aacf/` under the clone, or set `VITALX_MODELS_DIR` to the parent of that model directory. Check all three digests against the committed pins **before loading** them. The model SHA-256 is `0977b94c2640f3d8a8f5ff9e3aff93caa4c3d8b710a4951634314af8f504aea8`. [File sizes and all SHA-256 pins](backend/cloud/model-files.json)

```sh
# From the repository root on macOS
shasum -a 256 models/hgb-fa94417d2666aacf/{model.joblib,metadata.json,policy.json}
```

<details>
<summary><strong>Prepare data for an independent installation</strong></summary>

Synthetic cases are generated in memory. For local historical replay, obtain the operator's calibration-only prepared directory, or follow the acquisition procedure on a separate research machine. The data preparation commands below download and process the full public development release. Keep that corpus outside the demo service. An operator protecting an existing sealed evaluation should use the prepared replay package.

```sh
# In a fresh clone for independent data preparation
(cd backend && PYTHONPATH=src uv run --frozen python -m vitalx.data.acquire)
(cd backend && PYTHONPATH=src uv run --frozen python -m vitalx.data.pipeline)
# From the root, choose a NEW destination for the calibration-only sample
PYTHONPATH=backend/src backend/.venv/bin/python scripts/prepare_round1.py artifacts/round1
```

The acquisition step verifies source files. The pipeline produces the aggregate dataset summary, split manifest and private cohort. The preparation script creates a new directory and selects 24 calibration stays. Keep raw data, processed records and model binaries out of commits. Training a new artifact would create a separate research result. [Dataset procedure](docs/DATASET.md) · [Research reproduction and provenance limits](REPRODUCIBILITY.md)

</details>

### Prepared Mac and current local checkout

Check for existing listeners first. Reuse a healthy instance. On the prepared Round 1 Mac the console originally ran at **http://127.0.0.1:4173/**. Start the backend in one terminal at the repository root:

```sh
cd backend
VITALX_ACTIVE_MODEL=hgb-fa94417d2666aacf VITALX_DATA_DIR=../artifacts/round1 OMP_NUM_THREADS=1 PYTHONPATH=src .venv/bin/python -m uvicorn vitalx.api.app:app --app-dir src --host 127.0.0.1 --port 8000 --no-access-log
```

For the **current main branch**, use the development frontend for local inference. Its same-origin proxy sends API requests to port 8000. In another terminal:

```sh
cd frontend
npm run dev
# Open http://127.0.0.1:5173/
```

The prepared **pre-ORBITAL** checkout used `cd frontend && npm run build && npm run preview` at port 4173. On current main that command still builds and previews production assets, but the production bundle uses the judge gate and Vercel serverless relay. Plain Vite preview does not run that function. For the full production experience, use the hosted console. [Vite configuration](frontend/vite.config.ts) · [Production routing switch](frontend/src/api/judgeAccess.ts) · [Original demo runbook](ROUND-1-DEMO.md)

| Symptom | Check |
|---|---|
| API offline | Run `curl -fsS http://127.0.0.1:8000/api/health`. On macOS, `lsof -nP -iTCP:8000 -sTCP:LISTEN` identifies the listener. |
| Health responds but model unavailable | Check `curl -fsS http://127.0.0.1:8000/api/core/model`, the active model ID, file digests, model root and pinned environment. Health alone verifies only the API process. |
| Public pass works online but local preview fails | Run the development frontend on 5173 for the local API. The pass alone cannot provide the server-side relay. |
| No historical replay | Check `VITALX_DATA_DIR` and the calibration-only package. Hosted replay intentionally offers only SYN-001 and SYN-002. |

## Research API

The table describes the local API. Hosted browser requests use authenticated `/api/relay` routes. The cloud allowlist excludes raw prediction, dataset status and historical replay. For synthetic scoring, specify the active model ID exactly. An unavailable risk is returned as JSON `null` where the contract allows it.

| Method and endpoint | Parameters | Returned evidence |
|---|---|---|
| GET `/api/health` | None | Process health, e.g. provider-independent JSON `{"status":"ok"}` |
| GET `/api/core/model` | None | Active model ID, calibration status and operating policy |
| POST `/api/core/predict` | JSON `model_id`, `patient_ref`, `hour` | One risk for a history prefix, calibration status and disclaimer (local only) |
| GET `/api/monitor/patients` | None | Available synthetic and prepared historical replay choices |
| GET `/api/monitor/timeline` | Query `model_id`, `patient_ref` | Hours, vitals, causal risk series and observed integrity flags |
| GET `/api/guard/config` | None | Detector configuration used to interpret the flags |
| GET `/api/lab/scenarios` | Query integer `hour` | Default panel, measurement choices, parameter bounds and scenario IDs |
| POST `/api/lab/perturb` | Prediction fields plus one `scenario` | Baseline and altered values and risks over time, plus newly introduced flags |
| POST `/api/lab/stability` | Prediction fields plus `scenarios` array | Baseline, per-scenario scores, range, threshold, ranking and verdict |
| GET `/api/evidence/summary` | None | Model reports, protocol metadata and evaluation status |
| GET `/api/dataset/summary` | None | Aggregate cohort and partition statistics |
| GET `/api/dataset/status` | None | Local dataset preparation status |

<details>
<summary><strong>Copyable synthetic request and observed response fields</strong></summary>

```sh
curl -fsS http://127.0.0.1:8000/api/lab/stability \
  -H 'Content-Type: application/json' \
  -d '{
    "model_id":"hgb-fa94417d2666aacf", "patient_ref":"SYN-002", "hour":48,
    "scenarios":[{"measurement":"Temp","kind":"scale",
                  "params":{"start_hour":43,"factor":0.85}}]
  }'
```

Response excerpt for this single fault, expressed as probabilities:

```json
{
  "baseline_risk": 0.03707,
  "empirical_range": [0.01113, 0.03707],
  "threshold": 0.0166358595194085,
  "crosses_threshold": true,
  "verdict": "verification_recommended"
}
```

The 36-scenario range is wider because it also contains upward shifts. To construct that request, fetch `/api/lab/scenarios?hour=48` and pass each item's `measurement`, `kind` and `params`. Local requests accept hours 1–400 subject to available history, up to 64 scenarios and an optional threshold override. The cloud caps hours at 48 and scenarios at 36 and requires the frozen threshold. [Schemas](backend/src/vitalx/api/schemas.py) · [Handlers](backend/src/vitalx/api/predict.py)

</details>

## Cloud, security and privacy

The hosted production build uses Vercel for the frontend and relay, and Railway for CPU inference. A judge pass is kept in page memory. The relay verifies the pass, limits routes and methods, and adds a separate server credential for the fixed HTTPS backend origin. FastAPI checks both credentials. Railway exposes minimal health and readiness responses to anonymous requests. The hosted model reads a private volume, snapshots three allowlisted files and verifies their size and SHA-256 before deserialization. Historical rows, training endpoints and model downloads are excluded. [Live judge console](https://eidolon-vital-x.vercel.app/) · [Deployment record](docs/ORBITAL.md)

| Boundary | Implemented controls | Operational limit |
|---|---|---|
| Local operator API | Loopback startup, explicit CORS origins, strict request schemas, 64 KiB request-body cap including streamed bodies, bounded fault parameters | Local artifact verification trusts local metadata. Use only authenticated, pinned project artifacts. The operator API is intended for a trusted host. |
| Browser and relay | HTTPS, production CSP, frame and MIME protections, route and method allowlists, bounded body and upstream timeout | A judge pass is a bearer credential. Share privately and rotate after disclosure. |
| Cloud inference | Synthetic patient allowlist, one worker process, two model jobs, up to 12 active API requests, per-judge limit of 120 requests/minute, generic cloud error responses | Quotas are process-local. No measured multi-replica coordination, sustained public load guarantee or production clinical service agreement. |

Service availability depends on the existing hosting allowances. The Railway backend was deployed on trial credits. If live inference is unavailable, the landing page includes a labeled recording. [Local security review](SECURITY-AUDIT.md) · [Backend middleware](backend/src/vitalx/api/security.py)

## Engineering verification

| Check | Result and conditions |
|---|---|
| Backend regression | **149 passed**, six warnings on the LIVEWIRE code using fixture-based pytest on Python 3.12. Ruff passed. mypy reported no issues in 43 source files. |
| Frontend | TypeScript build and Vite production bundle succeeded. Oxlint passed. The Node relay test passed. |
| Interaction | The SYNAPSE acceptance record covers **10 workflows**, including keyboard controls, 2D fallback, pinning, hour changes and retry. The hosted gallery was captured separately in Chrome with the live synthetic model. |
| Local interaction time | Five fresh Chrome contexts on the prepared Intel Mac with UHD Graphics 630. Median **347 ms** to Overview prediction, **109 ms** from signature click to verdict, **844 ms** from opening the landscape to scenario detail. |
| Short camera sample | Across 45 frame intervals during one rotation, median **16.6 ms**, p95 **17.8 ms**. Sustained frame rate and performance on other GPUs are unmeasured. |
| Independent fault scoring | Median **59.94 ms** for the batched 36-fault panel in the sampled held-out study. HTTP and browser rendering are outside that timing. |

The hosted end-to-end checks and local timings answer different questions. Network and cold-start time for a judge will vary. [Workflow and timing record](docs/design/synapse/README.md) · [Hosted acceptance](docs/ORBITAL.md)

## Team and event

**Team EIDOLON** · **AI in Healthcare** · **IGNITRON 2K26 — CODE RUSH**, GM University, Davanagere. The project's verified organizer record lists **3 December 2026, 14:00 IST to 4 December 2026, 14:00 IST**. Individual phase windows and tag permissions require organizer confirmation. [Event and submission record](FINAL-SUBMISSION.md)

| Member | Assigned responsibility | What the integrated history supports |
|---|---|---|
| [Skanda M P](https://github.com/skandamp-sudo) | Team lead, architecture and core engineering | Integrated the console and implemented the frozen evaluation controls, scorer and deployment work. |
| [Kavana Y M](https://github.com/kavana305) | Frontend and UI/UX | Uploaded the RiskStatus component at its assigned path. Implementation TODOs remain in this inactive starter. |
| [Jeevan T G](https://github.com/jeevan-stack) | Machine learning and data engineering | Uploaded the experimental trend-feature starter and its tests. Numerical TODOs remain. The active model uses the frozen features module. |
| [Namratha G R](https://github.com/namrathagr2005) | QA and security | Added the QA package initializer. The assigned API-validation test module was absent from integrated main at review. |

Commit authorship establishes the uploaded change. It cannot establish independent completion or official phase eligibility. [Contributor evidence and commit references](docs/collaboration/OMEGA-STATUS.md) · [Team contribution guide](docs/collaboration/README.md)

## Limitations and future work

- **Clinical scope.** The evidence is retrospective and drawn from two source hospitals. External hospital validation, prospective evaluation and assessment of patient outcomes remain necessary. The illustrative anatomy provides navigation only.
- **Fault realism.** Scenario magnitudes and frequencies are engineering choices. Real devices can fail jointly and intermittently. Validation against observed device faults and clinical workflows would improve interpretation.
- **Review workload.** V1 requested verification on 86% of the sampled held-out panels. Human review time, response and benefit are unknown. Selective verification deserves further study on new development cohorts and a new prespecified evaluation.
- **Study design.** The independent fault sample tested negative assessment hours. It cannot answer how often corrupted measurements suppress a true positive alert. Undefined metrics stay undefined. Abstentions accrue no credit.
- **Engineering scope.** Venue projection, physical mobile devices, Safari, screen-reader sessions and sustained GPU load require separate verification. Broader production use would require stronger identity lifecycle, operational monitoring and load validation.

## Documentation and reproducibility

| To inspect or reproduce | Source |
|---|---|
| Source data, checksums, split provenance and acquisition procedure | [Dataset record](docs/DATASET.md) · [Official PhysioNet dataset and citation](https://physionet.org/content/challenge-2019/1.0.0/) |
| Research design, original frozen operating points and known data-read limitations | [Methods](RESEARCH-METHODOLOGY.md) · [Development protocol](docs/EVALUATION_PROTOCOL.md) |
| Frozen model fingerprints, preregistration, official utility scorer and cluster intervals | [Freeze manifest](experiments/equilibrium/freeze.json) · [Evaluation addendum](docs/EQUILIBRIUM-PROTOCOL.md) · [Pinned official scorer](https://github.com/physionetchallenges/evaluation-2019/blob/467c49b514542be7a4a0bafe40fa2c3b064dda2e/evaluate_sepsis_score.py) |
| Bootstrap and numerical checks without touching held-out observations | [Reproducibility instructions](REPRODUCIBILITY.md) · [Independent results](docs/EQUILIBRIUM-RESULTS.md) |
| Judge script, release materials and system ownership | [Walkthrough](JUDGE-WALKTHROUGH.md) · [Presentation](docs/submission/presentation.html) · [Architecture](docs/ARCHITECTURE.md) · [Research report](FINAL-REPORT.md) |
| Software used in the model and console | [scikit-learn](https://scikit-learn.org/stable/) · [FastAPI](https://fastapi.tiangolo.com/) · [React](https://react.dev/) · [Vite](https://vite.dev/) |

The published freeze manifest has SHA-256 `9a3300f380871f897d61bf6c2a7116e9be6c8cb946eff57a9652012477eccfca`. The held-out runner reserved access before reading observations and checkpointed by patient under an exclusive lock. This README uses the sealed aggregate output. The original training command loaded a combined cohort before indexing development partitions, and its recorded source tree was dirty. Those facts limit exact reconstruction of the historical training process. [Audit and provenance](RESEARCH-METHODOLOGY.md)
