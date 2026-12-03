# EIDOLON VITAL-X

**Early sepsis risk under sensor failure** · Team EIDOLON · CODE RUSH 2026

An ICU monitor reports one temperature. What happens to a sepsis alert if that reading is wrong? VITAL-X replays a patient's history hour by hour, changes one measurement on a copy, and runs the same calibrated model again. The two predictions show whether the alert depends on that measurement.

[Three-minute judge walkthrough](ROUND-1-DEMO.md) · [Engineering verification](docs/design/TRANSCENDENCE.md) · [Architecture](docs/ARCHITECTURE.md) · [Evaluation protocol](docs/EVALUATION_PROTOCOL.md)

![VITAL-X PRISM Overview with its conceptual intelligence core and synthetic replay.](docs/design/synapse/01-signal-orbits.jpg)

[Try the SYNAPSE investigation and see the before-and-after gallery](docs/design/synapse/README.md) · [Watch the recorded investigation](docs/design/synapse/investigation.webm).

> **Research use only.** Clinical validation is pending. Do not use VITAL-X for patient care.

## What did the policy cost?

At the last recorded hour of 24 selected calibration stays, 37 of 864 simulated faults changed the alert decision. The policy requested review for 23 stays. The one remaining stay had a negative label. This workload limits how much the policy can automate. The independent evaluation included 6,051 stays. V1 requested review on 86% of the 200 sampled fault panels. [Equilibrium results](docs/EQUILIBRIUM-RESULTS.md) [Research report](FINAL-REPORT.md) · [Evaluation results](EVALUATION-RESULTS.md) · [Judge walkthrough](JUDGE-WALKTHROUGH.md)

## One reading can change the alert

At hour 48 of **Gradual deterioration**, a synthetic ICU stay, the recorded measurements put the model above its research alert threshold. Simulating a temperature sensor that reads 15% low from hour 43 moves the estimate below it.

| Recorded estimate | With the simulated fault | Alert threshold | Stability verdict |
|---:|---:|---:|---|
| **3.707%** | **1.113%** | **1.664%** | Verify the measurement |

![The Lab plots 36 discrete sensor faults. The selected temperature under-read shows 1.113 percent risk against an original estimate of 3.707 percent.](docs/design/genesis/09-fullscreen-universe.jpg)

Each point scores one altered history at the selected hour. Its height gives the calibrated estimate. The dashed plane marks the threshold, and the diamond marks the original estimate. Select a point or use the 2D matrix to read the corresponding measurement and fault. [Reproduce this experiment](ROUND-1-DEMO.md)

## Follow an estimate through the app

| Workspace | What you can do |
|---|---|
| **Overview** | Check the API and model, select a recorded signal or hour, and enter the guided Judge Experience. |
| **Monitor** | Rotate an illustrative anatomical atlas. Select a vital sign to inspect its recorded value, missingness and history across two hours. |
| **Guard** | Select a channel and hour in the integrity heatmap. Compare signals and inspect the observation that triggered a flag. |
| **Core** | Follow six steps from recorded measurements through causal processing, boosted trees, isotonic calibration and stability analysis. |
| **Lab** | Apply one fault, inspect the 36-scenario landscape or play it through time. A synchronized numeric matrix provides keyboard access to every result. |
| **Evidence** | Compare training-fold results, inspect partitioning and provenance, and compare review workload and independent held-out outcomes. |

## What has been measured?

The PhysioNet/CinC 2019 cohort contains **40,336 patients and 1,552,210 hourly observations**. Patients were split before fitting, so all hours from one stay belong to a single partition. Model selection used three patient-grouped folds within the training partition. About 1.8% of training hours carried a positive label. [Dataset and provenance](docs/DATASET.md)

| Model | Mean CV AUROC | Mean CV AUPRC |
|---|---:|---:|
| Logistic regression | 0.790 | 0.081 |
| **Histogram gradient boosting** | **0.820** | **0.095** |

The selected model uses 82 features computed from observations available by the assessed hour. A separate calibration partition supplied the isotonic calibration and alert threshold. In a dry run on that same partition, about **5.6 hours per 24** were flagged among patients who never developed sepsis. Held-out performance remains unknown. The range shown in Lab describes sensitivity to the simulated faults and has no statistical confidence level. [Development results and frozen protocol](docs/EVALUATION_PROTOCOL.md)

## Run locally

The verified Round 1 demo uses Python 3.12, uv, Node.js 22.12+ and npm on CPU. Model binaries and patient records stay on the operator's machine. Even the synthetic replay needs the local calibrated model; historical replay also needs the prepared calibration stays.

**On the prepared demo machine**, follow the two-terminal startup instructions and open the production preview at `http://127.0.0.1:4173`. [Demo runbook](ROUND-1-DEMO.md)

**For a fresh checkout**, install the pinned project dependencies. A fresh clone can build and run fixture-based checks. Loading the demonstration model requires the local artifacts described in the runbook.

```sh
git clone https://github.com/skandamp-sudo/eidolon-vital-x.git vital-x-demo
cd vital-x-demo
(cd backend && uv sync --frozen)
(cd frontend && npm ci)
```

Run the repository checks from that folder:

```sh
(cd backend && uv run pytest && uv run ruff check src tests && uv run mypy)
(cd frontend && npm run build && npm run lint)
```

For data acquisition, model preparation and artifact checksums, see the [dataset guide](docs/DATASET.md), [engineering handover](HANDOVER.md) and [frozen model record](docs/EVALUATION_PROTOCOL.md).

## Team EIDOLON

| Team member | Project role |
|---|---|
| Skanda M P | Architecture, backend, stability engine and integration |
| Kavana Y M | Frontend and UI/UX |
| Jeevan T G | Machine learning and data |
| Namratha G R | QA and security |

[Contribution guide](docs/collaboration/README.md) · [Research question and methodology](docs/RESEARCH_PROTOCOL.md)
