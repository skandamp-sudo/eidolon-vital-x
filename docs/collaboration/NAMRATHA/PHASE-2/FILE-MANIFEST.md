<!-- package NAMRATHA revision r4, source commit 6eb86f940fb7c59d3be93de17f1fb2fbffd5a7fd -->
# File manifest · Namratha · Official Phase 2

Every path below was checked against the repository at commit `6eb86f940fb7c59d3be93de17f1fb2fbffd5a7fd`. Folders that don't exist yet are created by your upload.

| Local file (in this folder) | Required work | Exact destination in the repository | New or modified | Depends on | Acceptance | Verify with | Commit message |
|---|---|---|---|---|---|---|---|
| `test_fault_simulation.py` | Complete the TODO tests | `backend/tests/qa/test_fault_simulation.py` | new | backend/tests/qa/__init__.py from Phase 1; vitalx.lab.faults | Every case in TASK.md is tested and passes | `cd backend && uv sync && uv run pytest tests/qa -v` | `test(qa): add sensor-failure simulation tests` |

## Not part of this phase

Do not upload or edit anything else. In particular, never upload:

- the whole repository folder, or any `.zip` file
- this package's `TASK.md`, `START-HERE.md`, `COMMIT-INSTRUCTIONS.md`, `FILE-MANIFEST.md` or `TESTING.md`
- `node_modules/`, `.venv/`, `dist/`, `__pycache__/`, `.DS_Store`
- `.env` files, passwords, tokens, keys
- any dataset file (`.psv`, `.csv`, `.npz`) or anything from `data/`
- model files (`.joblib`, `.pkl`)
