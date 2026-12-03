<!-- package JEEVAN revision r4, source commit 6eb86f940fb7c59d3be93de17f1fb2fbffd5a7fd -->
# File manifest · Jeevan · Official Phase 1

Every path below was checked against the repository at commit `6eb86f940fb7c59d3be93de17f1fb2fbffd5a7fd`. Folders that don't exist yet are created by your upload.

| Local file (in this folder) | Required work | Exact destination in the repository | New or modified | Depends on | Acceptance | Verify with | Commit message |
|---|---|---|---|---|---|---|---|
| `trend_features.py` | Implement trend_features() | `backend/src/vitalx/core/trend_features.py` | new | vitalx.core.features helpers; vitalx.data.schema | Shape (rows, 18), float32, causal, no cross-patient leak | `cd backend && uv sync && uv run pytest tests/test_trend_features.py -v` | `feat(ml): add causal 12h min/max and 6h delta trend features` |
| `test_trend_features.py` | Complete the TODO tests | `backend/tests/test_trend_features.py` | new | trend_features.py above; vitalx.data.causality | Covers causality, a hand example, NaN, two patients, input unchanged | `cd backend && uv sync && uv run pytest tests/test_trend_features.py -v` | `feat(ml): add causal 12h min/max and 6h delta trend features` |

## Not part of this phase

Do not upload or edit anything else. In particular, never upload:

- the whole repository folder, or any `.zip` file
- this package's `TASK.md`, `START-HERE.md`, `COMMIT-INSTRUCTIONS.md`, `FILE-MANIFEST.md` or `TESTING.md`
- `node_modules/`, `.venv/`, `dist/`, `__pycache__/`, `.DS_Store`
- `.env` files, passwords, tokens, keys
- any dataset file (`.psv`, `.csv`, `.npz`) or anything from `data/`
- model files (`.joblib`, `.pkl`)
