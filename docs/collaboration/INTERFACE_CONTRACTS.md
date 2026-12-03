# Interface contracts

These are the source of truth:

- Backend: `backend/src/vitalx/contracts.py`
- Frontend: `frontend/src/api/types.ts`

The two must change together, with agreement from all four members.

## Data

| Item | Definition |
|---|---|
| Patient history | `np.ndarray` float64, shape `(hours, 41)`, columns `schema.EXPECTED_COLUMNS`, NaN = not measured, sorted by `ICULOS` |
| Patient ID | `"A-p000001"` style, unique across hospitals; never a model input, never sent to the browser in bulk |
| Predictors | `data.features.PREDICTORS` (40 columns). Excludes `SepsisLabel`, `patient_id`, `hospital` |
| No future data | Use `data.features.observed_history(rows, t)`; a score at hour t sees rows with `ICULOS <= t` only |
| Splits | `data/processed/split_manifest.csv` from `vitalx.data.split`. Fit on `train`, calibrate on `calibration`, evaluate once on `test` |

## Backend protocols (`vitalx.contracts`)

| Contract | Owner | Rule |
|---|---|---|
| `RiskModel.predict_hourly(history) -> ndarray` | Core (`core/models.TrainedModel`) | One risk in [0, 1] per row; row t uses rows ≤ t only; NaN if it cannot score, never 0 |
| `IntegrityChecker.assess(history) -> list[IntegrityFlag]` | Core (`guard/engine.GuardEngine`) | Annotates only; never edits values; `origin` is `observed` for real data, `simulated` for LAB output |
| `Fault.apply(history, FaultScenario) -> ndarray` | Core (LAB) | Deterministic, returns a copy, parameters within documented bounds |
| `StabilityReport` | Core (LAB) | `empirical_range` is a sensitivity range over tested scenarios, **not a confidence interval** |
| `StabilityVerdict.UNAVAILABLE` | All | Must never be shown or treated as low risk |

## HTTP API

| Endpoint | Status | Response type |
|---|---|---|
| `GET /api/health` | live | `{status: "ok"}` |
| `GET /api/dataset/status` | live | `DatasetStatus` |
| `GET /api/dataset/summary` | live, 503 until built | `DatasetSummary` |
| `POST /api/core/predict` (`PredictRequest` → `PredictResponse`), `POST /api/lab/stability` (`StabilityRequest` → `StabilityReport`) | live; 503 until the operator sets `VITALX_ACTIVE_MODEL`; calibration and test patients only | see `api/schemas.py` |
| `GET /api/monitor/...`, `/api/guard/...`, `/api/core/...`, `/api/lab/...`, `/api/evidence/...` | planned | specified when each phase starts |

API rules, enforced by `vitalx/api/security.py` and its tests:

- GET for health and dataset routes; POST only on `/api/core/predict` and `/api/lab/stability`, with strict schemas.
- Bodies over 64 KiB are rejected.
- CORS allowlist only.
- Generic 500 responses with no stack traces.
- Security headers and CSP on every response.
- No endpoint returns raw records or accepts patient-data uploads.

Endpoints that take input use strict Pydantic models (`api/schemas.py`) (`extra="forbid"`, bounded numbers, finite floats only).

## Teammate extension points

| Owner | Plugs into | Contract |
|---|---|---|
| Jeevan | `core/trend_features.py` | `trend_features(values, offsets) -> (rows, k) float32` plus `TREND_FEATURE_NAMES`; must pass `assert_causal` |
| Jeevan | `evidence/utility.py` | `utility_score(labels_by_patient, preds_by_patient) -> float`, per the official 2019 challenge definition |
| Kavana | `components/risk/RiskStatus.tsx` | props `{ risk: number \| null; threshold: number; verdict?: StabilityVerdict }` |
| Kavana | `components/integrity/IntegrityTimeline.tsx` | props `{ flags: IntegrityFlag[]; hours: number }` |
| Namratha | `backend/tests/qa/` | black-box tests against `api.schemas`, `lab.faults` and the HTTP API; never edits source |
