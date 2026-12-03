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
| `RiskModel.predict_hourly(history) -> ndarray` | ML | One risk in [0, 1] per row; row t uses rows ≤ t only; NaN if it cannot score, never 0 |
| `IntegrityChecker.assess(history) -> list[IntegrityFlag]` | ML (GUARD) | Annotates only; never edits values |
| `Fault.apply(history, FaultScenario) -> ndarray` | Core (LAB) | Deterministic, returns a copy, parameters within documented bounds |
| `StabilityReport` | Core (LAB) | `empirical_range` is a sensitivity range over tested scenarios, **not a confidence interval** |
| `StabilityVerdict.UNAVAILABLE` | All | Must never be shown or treated as low risk |

## HTTP API

| Endpoint | Status | Response type |
|---|---|---|
| `GET /api/health` | live | `{status: "ok"}` |
| `GET /api/dataset/status` | live | `DatasetStatus` |
| `GET /api/dataset/summary` | live, 503 until built | `DatasetSummary` |
| `GET /api/monitor/...`, `/api/guard/...`, `/api/core/...`, `/api/lab/...`, `/api/evidence/...` | planned | specified when each phase starts |

API rules, enforced by `vitalx/api/security.py` and its tests:

- GET only.
- Bodies over 64 KiB are rejected.
- CORS allowlist only.
- Generic 500 responses with no stack traces.
- Security headers and CSP on every response.
- No endpoint returns raw records or accepts patient-data uploads.

Future endpoints that take input must use strict Pydantic models (`extra="forbid"`, bounded numbers, finite floats only).
