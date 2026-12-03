<!-- package JEEVAN revision r4, source commit 6eb86f940fb7c59d3be93de17f1fb2fbffd5a7fd -->
# File manifest · Jeevan · Official Phase 2

Every path below was checked against the repository at commit `6eb86f940fb7c59d3be93de17f1fb2fbffd5a7fd`. Folders that don't exist yet are created by your upload.

| Local file (in this folder) | Required work | Exact destination in the repository | New or modified | Depends on | Acceptance | Verify with | Commit message |
|---|---|---|---|---|---|---|---|
| `utility.py` | Implement patient_utility, normalized_utility, bootstrap_ci | `backend/src/vitalx/evidence/utility.py` | new | numpy; called by backend/src/vitalx/evidence/evaluate.py (do not edit it) | Hand-computed cases match; perfect = 1.0, never = 0.0; CI ordered and reproducible | `cd backend && uv sync && uv run pytest tests/test_utility.py -v` | `feat(evidence): add official challenge utility score and patient bootstrap CIs` |
| `test_utility.py` | Complete the TODO tests | `backend/tests/test_utility.py` | new | utility.py above | Covers every acceptance criterion in TASK.md | `cd backend && uv sync && uv run pytest tests/test_utility.py -v` | `feat(evidence): add official challenge utility score and patient bootstrap CIs` |

## Not part of this phase

Do not upload or edit anything else. In particular, never upload:

- the whole repository folder, or any `.zip` file
- this package's `TASK.md`, `START-HERE.md`, `COMMIT-INSTRUCTIONS.md`, `FILE-MANIFEST.md` or `TESTING.md`
- `node_modules/`, `.venv/`, `dist/`, `__pycache__/`, `.DS_Store`
- `.env` files, passwords, tokens, keys
- any dataset file (`.psv`, `.csv`, `.npz`) or anything from `data/`
- model files (`.joblib`, `.pkl`)
