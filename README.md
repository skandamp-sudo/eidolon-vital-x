# EIDOLON VITAL-X

**Early sepsis risk under sensor failure** · Team EIDOLON · CODE RUSH 2026

An ICU monitor reports one temperature. What happens to a sepsis alert if that reading is wrong? VITAL-X replays a patient's history hour by hour, changes one measurement on a copy, and runs the same calibrated model again. The two predictions show whether the alert depends on that measurement.

[Three-minute demo](ROUND-1-DEMO.md) · [Architecture](docs/ARCHITECTURE.md) · [Evaluation protocol](docs/EVALUATION_PROTOCOL.md)

> **Research use only.** Clinical validation is pending. Do not use VITAL-X for patient care.

## One reading can change the alert

At hour 48 of **Gradual deterioration**, a synthetic ICU stay, the recorded measurements put the model above its research alert threshold. Simulating a temperature sensor that reads 15% low from hour 43 moves the estimate below it.

| Recorded estimate | With the simulated fault | Alert threshold | Stability verdict |
|---:|---:|---:|---|
| **3.707%** | **1.113%** | **1.664%** | Verify the measurement |

<p align="center">
  <img src="docs/design/screenshots/after-monitor-1440.png" width="680" alt="Monitor replay of the synthetic Gradual deterioration case. The risk curve rises above the threshold late in the stay, with six vital-sign traces below.">
</p>

*Monitor shows the original hour-48 estimate rounded to 3.71%. Lab tests the same hour against a single fault or a panel of 36 scenarios.* [Explore the recorded demo](ROUND-1-DEMO.md) · [View the Lab screenshot](docs/design/screenshots/after-lab-1440.png)

## Follow an estimate through the app

| Workspace | What you can do |
|---|---|
| **Overview** | Check model availability and choose a synthetic demonstration case. |
| **Monitor** | Scrub through a stay to see the risk estimate beside the six vital signs available at each hour. |
| **Guard** | Inspect missing, stale or repeated readings. A flag identifies a pattern worth checking. |
| **Core** | Inspect the active model, its calibration and the origin of its alert threshold. |
| **Lab** | Simulate a dropout, stuck reading, scale error, drift or spike. See which faults move the estimate across the threshold. |
| **Evidence** | Trace a reported result to its dataset, patient partition and evaluation method. |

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

**For a fresh checkout**, the reference demo revision is [`22c6bd1`](https://github.com/skandamp-sudo/eidolon-vital-x/tree/22c6bd1d461b1db23ad3918f0e060b59e439c656). The later `e85b410` snapshot has a TypeScript build failure in the contributed RiskStatus starter. To reproduce the reference environment in a separate folder:

```sh
git clone https://github.com/skandamp-sudo/eidolon-vital-x.git vital-x-demo
cd vital-x-demo
git switch --detach 22c6bd1d461b1db23ad3918f0e060b59e439c656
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
