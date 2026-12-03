# Architecture

Localhost-first. A FastAPI backend (Python 3.12, CPU only) serves a React + TypeScript + Tailwind frontend (Vite). No Docker, no paid or external inference services.

```
data/raw/            PhysioNet .psv files + PROVENANCE.json + MANIFEST.csv   (gitignored)
data/processed/      cohort.npz, split_manifest.csv, ingestion_issues.csv,
                     dataset_summary.json                                      (gitignored)
backend/src/vitalx/
  data/              schema, acquire, ingest, split, features, pipeline        [Phase 0B: done]
  api/               FastAPI app + routers (health, dataset)                   [Phase 0B: done]
  monitor/           patient replay, temporal risk                             [planned]
  guard/             missingness, staleness, implausible values, jumps         [planned]
  core/              temporal model, probability, calibration                  [planned]
  lab/               fault injection, Risk Stability Engine                    [planned]
  evidence/          experiments, baselines, metrics, limitations             [planned]
frontend/src/        one shell; workspaces will live under src/workspaces/<name>/
```

## Data flow

1. `python -m vitalx.data.acquire` lists the official PhysioNet open-data bucket, downloads every training `.psv`, verifies each file's MD5, and records provenance.
2. `python -m vitalx.data.pipeline` parses and validates every file, builds the cohort, writes the issue log, creates the patient-level split, and writes aggregate statistics.
3. The API serves `dataset_summary.json` (cached by modification time). It never reads raw records at request time.

## Module contracts

| Module | Contract |
|---|---|
| `data.schema` | The 40 features and `SepsisLabel`, in file order. `predictor_columns()` removes the label and identifiers. |
| `data.ingest` | `parse_psv_text` → `Record` with values and `Issue`s. Errors exclude the patient; warnings keep it. NaN is preserved. |
| `data.split` | `make_splits` is deterministic (seed 42, independent of input order) and patient-level. `verify_disjoint` raises on any overlap. |
| `data.features` | `observed_history(rows, t)` keeps ICULOS ≤ t. `predictor_matrix` never includes the label. |
| `api.dataset` | `GET /api/dataset/status`: readiness. `GET /api/dataset/summary`: aggregates, or 503 if not built. |

All five workspaces will share one prediction pipeline from `core`. `lab` and `guard` call it; they never keep a model of their own.

## Endpoints

| Method | Path | Returns |
|---|---|---|
| GET | `/api/health` | `{"status": "ok"}` |
| GET | `/api/dataset/status` | `ready`, which artifacts exist, patient count, build time |
| GET | `/api/dataset/summary` | Aggregate statistics; 503 if not built. No per-patient data. |

## Platform notes

The repository lives in an iCloud-managed folder (`~/Desktop`). macOS marks `.pth` files there as hidden, and Python 3.12 skips hidden `.pth` files, so the editable install is invisible at runtime. pytest sets `pythonpath = ["src"]`. Run other entry points with `PYTHONPATH=src` or `uvicorn --app-dir src`.
