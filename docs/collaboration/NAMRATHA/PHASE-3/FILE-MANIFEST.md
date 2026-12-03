<!-- package NAMRATHA revision r3, source commit 9b00e843d040521602f05fa5cf7828f9d5da4980 -->
# File manifest · Namratha · Official Phase 3

Every path below was checked against the repository at commit `9b00e843d040521602f05fa5cf7828f9d5da4980`. Folders that don't exist yet are created by your upload.

| Local file (in this folder) | Required work | Exact destination in the repository | New or modified | Depends on | Acceptance | Verify with | Commit message |
|---|---|---|---|---|---|---|---|
| `test_security_regression.py` | Complete the TODO tests | `backend/tests/qa/test_security_regression.py` | new | vitalx.api.app; vitalx.core.artifacts | Every control in TASK.md is tested and passes | `cd backend && uv sync && uv run pytest tests/qa -v` | `test(qa): add security regression suite` |
| `SECURITY_REVIEW.md` | Fill in the template | `docs/qa/SECURITY_REVIEW.md` | new | Results of the tests above | Each control has a result and evidence | `(read the file on GitHub)` | `test(qa): add security regression suite` |

## Not part of this phase

Do not upload or edit anything else. In particular, never upload:

- the whole repository folder, or any `.zip` file
- this package's `TASK.md`, `START-HERE.md`, `COMMIT-INSTRUCTIONS.md`, `FILE-MANIFEST.md` or `TESTING.md`
- `node_modules/`, `.venv/`, `dist/`, `__pycache__/`, `.DS_Store`
- `.env` files, passwords, tokens, keys
- any dataset file (`.psv`, `.csv`, `.npz`) or anything from `data/`
- model files (`.joblib`, `.pkl`)
