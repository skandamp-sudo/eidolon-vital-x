<!-- package NAMRATHA revision r3, source commit 9b00e843d040521602f05fa5cf7828f9d5da4980 -->
# Namratha · Official Phase 1 · API input-validation tests

**Goal:** an independent test suite that tries to send bad input to VITAL-X and proves it is rejected safely. You test from the outside; you do **not** change application code. If a test of yours fails, that is a **finding**: open a GitHub issue for it.

## Destinations in the repository

| Starter file in this package | Put it at (repository path) |
|---|---|
| `__init__.py` (empty) | `backend/tests/qa/__init__.py` |
| `test_api_validation.py` | `backend/tests/qa/test_api_validation.py` |

## Interfaces you test (already in the repo)

**Request schemas,** `vitalx.api.schemas`:

| Model | Fields and rules |
|---|---|
| `PredictRequest` | `model_id` matches `^[a-z0-9][a-z0-9-]{2,63}$`; `patient_ref` matches `^(?:[AB]-p\d{6}|SYN-\d{3})$` (historical or synthetic case); `hour` is an int, 1 … 400. Unknown fields are rejected. |
| `StabilityRequest` | Same fields, plus `scenarios` (1 … 64 items) and an **optional** `threshold` (0 … 1; when omitted the active model's policy threshold is used). |
| `FaultScenarioIn` | `measurement`, `kind` ∈ {dropout, stale, scale, drift, spike}, `params` (at most 4 finite numbers) |

Invalid input raises `pydantic.ValidationError`.

**HTTP API** (use `fastapi.testclient.TestClient` with `vitalx.api.app.app`):

| Request | Expected |
|---|---|
| `GET /api/health` | 200 |
| `GET /api/dataset/status` | 200; `ready` is false when `VITALX_DATA_DIR` points to an empty folder |
| `GET /api/dataset/summary` | 503 when the data is missing |
| POST, PUT, DELETE or PATCH on `/api/health` or `/api/dataset/*` | 405 |
| Request bodies over 64 KiB | 413 |

## What to test (at least 12 tests)

1. A valid `PredictRequest` is accepted.
2. Each `PredictRequest` field rejects bad values: path-like `model_id`, uppercase, too long; `patient_ref` like `../x`, `A-p1`, `C-p000001`; `hour` of 0, −1, 401, `"5"` as a string, 3.5.
3. Extra fields are rejected.
4. `StabilityRequest`: 0 scenarios and 65 scenarios are rejected; `threshold` of −0.1, 1.1 or NaN is rejected.
5. `FaultScenarioIn`: unknown `kind`, more than 4 params, an `inf` or `nan` param value are rejected.
6. HTTP: summary without data returns 503 and the body contains no file paths (`/Users`, `data/`).
7. HTTP: write methods return 405; oversized bodies return 413.
8. HTTP: error responses never contain `Traceback`.

Tip: use `@pytest.mark.parametrize` to test many bad values with one test function.

## Acceptance criteria

- [ ] At least 12 meaningful tests, all passing (or a filed issue for each real failure)
- [ ] Tests never need the real dataset (use `tmp_path` + `monkeypatch.setenv("VITALX_DATA_DIR", ...)`)
- [ ] `uv run ruff check tests` passes
- [ ] The pull request contains only files under `backend/tests/qa/`

## Verify

```bash
cd backend && uv sync && uv run pytest tests/qa -v
```

```bash
cd backend && uv run ruff check tests
```

## Commit

- Branch: `namratha/phase1-api-validation-tests`
- Commit message: `test(qa): add API and schema input-validation tests`

## Integration

Your tests run automatically with `uv run pytest`. The team lead keeps them passing; any failure you find is fixed in application code, never by weakening your test.
