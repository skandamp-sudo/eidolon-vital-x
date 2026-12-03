# Handover

The state of the project for the next engineer or agent (including a future Codex takeover). Read this, then [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/RESEARCH_PROTOCOL.md](docs/RESEARCH_PROTOCOL.md).

## Team (locked roles)

| Member | GitHub | Role |
|---|---|---|
| Skanda M P | skandamp-sudo | Team lead, architecture, backend, Risk Stability Engine, security, integration |
| Kavana Y M | kavana305 | Frontend and UI/UX |
| Jeevan T G | jeevan-stack | Machine learning and data |
| Namratha G R | namrathagr2005 | QA and security |

Teammates' official-phase tasks are in `docs/collaboration/<NAME>/PHASE-n/`. **Do not implement those files for them.** Their commits must be their own.

## Engineering phases

| Internal phase | Status |
|---|---|
| 0A foundation | Done: repo, Python 3.12 venv (uv), FastAPI, React + TS + Tailwind |
| 0B data genesis | **Done:** 40,336 official files verified, 0 ingestion issues, 70/15/15 patient split (0 overlap, reproducible), dataset API, statistics in [docs/DATASET.md](docs/DATASET.md) |
| 1 ML, integrity and stability foundations | **In progress.** Done and tested on synthetic data: causal features, LR/HGB baselines, train-only preprocessing, separate calibration, guarded artifacts, GUARD detectors, LAB faults, **Risk Stability Engine** (`lab/stability.py`), and **`POST /api/core/predict` and `POST /api/lab/stability`**. Real data: one train-partition smoke test only (below). **Not yet run:** full-train fit, calibration, test evaluation. |

The organizers' three **official competition phases** are tracked separately in [docs/collaboration/README.md](docs/collaboration/README.md).

## Code map

| Path | What it does |
|---|---|
| `backend/src/vitalx/data/` | schema, acquire (S3 + MD5), ingest (validated), split (seed 42), features (predictor boundary), causality checker, pipeline |
| `backend/src/vitalx/core/` | `features.py` (causal-v1, 82 features), `config.py` (hashed experiment config), `models.py` (LR / HGB pipelines, Calibrator, TrainedModel), `train.py` (CV in train, calibrate, gated holdout), `artifacts.py` (guarded save/load), `metrics.py` |
| `backend/src/vitalx/guard/engine.py` | Missing, stale, frozen, implausible, abrupt-change and drift detectors; configurable; observed-origin flags only |
| `backend/src/vitalx/lab/faults.py` | Dropout, stale, scale, drift, spike faults; bounded params, deterministic copies |
| `backend/src/vitalx/lab/stability.py` | Risk Stability Engine: baseline vs scenarios, empirical range (not a CI), measurement ranking, threshold crossing, verdict; time-budgeted |
| `backend/src/vitalx/api/predict.py` | Predict and stability routes; model chosen by `VITALX_ACTIVE_MODEL` (an ID, checksum-verified); serves calibration and test patients only; never returns raw values |
| `backend/src/vitalx/api/` | `app.py`, `dataset.py` (status/summary), `security.py` (CORS, headers, CSP, 64 KiB cap, generic 500s), `schemas.py` (strict request models, not yet routed) |
| `backend/src/vitalx/contracts.py`, `frontend/src/api/types.ts` | Shared contracts; change both together |

## Commands

```bash
cd backend && uv sync && uv run pytest && uv run ruff check src tests && uv run mypy
```

```bash
cd frontend && npm install && npm run build && npm run lint
```

```bash
cd backend && PYTHONPATH=src uv run python -m vitalx.data.acquire && PYTHONPATH=src uv run python -m vitalx.data.pipeline
```

The third command rebuilds the data: about 8 minutes of download plus 90 seconds of processing.

```bash
cd backend && PYTHONPATH=src uv run python -m vitalx.core.train --model hgb --train-fraction 0.1
```

This is a smoke test on the train partition only. It is not a performance estimate.

`PYTHONPATH=src` is needed because the repo sits in an iCloud-managed folder, where macOS hides `.pth` files and breaks editable installs. pytest sets it itself.

## Rules that must not break

1. `SepsisLabel` is used as published (already t ≥ t_sepsis − 6 h). Never shift it.
2. Fit on `train` only. Calibrate on `calibration` only. Evaluate on `test` once per frozen model, through `evaluate_holdout(..., i_understand_this_uses_the_test_set=True)`.
3. Features at hour t use rows ≤ t. Run `assert_causal` on any new feature or model.
4. The stability range is empirical sensitivity over tested scenarios, **not a confidence interval**. `risk_unavailable` is never low risk.
5. GUARD flags never assert a sensor is defective. LAB output is always `simulated`.
6. Never commit `data/`, `models/`, `.env` files or credentials. Push normally only; never force-push. Never touch `~/.git` (the home folder is itself a git repo).

## Next actions (operator)

1. Real-data smoke test on a deterministic 10% train subset. Then fit both baselines on the full train split, calibrate on the calibration split, and save artifacts. Do not touch test.
2. Choose the stability scenario set per measurement (documented clinical rationale for each) and justify `INSTABILITY_DELTA`.
3. Frontend: wire VITAL MONITOR and VITAL LAB to the new routes. Kavana's `RiskStatus` and `IntegrityTimeline` plug in once merged.
4. GUARD plausible ranges with cited sources (back on the core backlog after the role change).
5. Consider enabling branch protection on `main` (operator decision).

## Real-data smoke test (engineering check, not a result)

`python -m vitalx.core.train --model hgb --train-fraction 0.1`, run on 2026-12-03 (config `ad5868a2a4ba6a3c`):

- 2,877 train-partition patients (deterministic seeded subset), 111,354 rows
- patient-grouped 3-fold CV inside train: fold AUROC 0.721 / 0.748 / 0.759; AUPRC 0.054 / 0.058 / 0.056; uncalibrated
- 79 s, 0.8 GB peak RSS

This shows the pipeline runs end to end on real data. **It is not a performance estimate:** subset, internal CV, no calibration, no test split.

## Known limitations

- No real-data model results exist yet; nothing about clinical performance can be claimed.
- Hospital A never records EtCO2. 370 sepsis patients are label-positive from hour 1, so early prediction is impossible for them. Report results with and without them.
- No authentication: localhost use only. The dev server sends no CSP; `vite preview` does.
