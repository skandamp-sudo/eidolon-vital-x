<!-- package JEEVAN revision r4, source commit 6eb86f940fb7c59d3be93de17f1fb2fbffd5a7fd -->
# File manifest · Jeevan · Official Phase 3

Every path below was checked against the repository at commit `6eb86f940fb7c59d3be93de17f1fb2fbffd5a7fd`. Folders that don't exist yet are created by your upload.

| Local file (in this folder) | Required work | Exact destination in the repository | New or modified | Depends on | Acceptance | Verify with | Commit message |
|---|---|---|---|---|---|---|---|
| `check_reproducibility.py` | Complete the TODOs | `experiments/check_reproducibility.py` | new | Prepared dataset on your machine; docs/DATASET.md | Exits 0 only when hash and counts match | `cd backend && uv run python ../experiments/check_reproducibility.py` | `docs(evidence): add independent reproducibility check and report` |
| `REPRODUCIBILITY.md` | Fill in from commands you ran | `docs/REPRODUCIBILITY.md` | new | Output of the script above | Every number copied from a real command | `(read the file on GitHub)` | `docs(evidence): add independent reproducibility check and report` |

## Not part of this phase

Do not upload or edit anything else. In particular, never upload:

- the whole repository folder, or any `.zip` file
- this package's `TASK.md`, `START-HERE.md`, `COMMIT-INSTRUCTIONS.md`, `FILE-MANIFEST.md` or `TESTING.md`
- `node_modules/`, `.venv/`, `dist/`, `__pycache__/`, `.DS_Store`
- `.env` files, passwords, tokens, keys
- any dataset file (`.psv`, `.csv`, `.npz`) or anything from `data/`
- model files (`.joblib`, `.pkl`)
