<!-- package KAVANA revision r3, source commit 9b00e843d040521602f05fa5cf7828f9d5da4980 -->
# File manifest · Kavana · Official Phase 3

Every path below was checked against the repository at commit `9b00e843d040521602f05fa5cf7828f9d5da4980`. Folders that don't exist yet are created by your upload.

| Local file (in this folder) | Required work | Exact destination in the repository | New or modified | Depends on | Acceptance | Verify with | Commit message |
|---|---|---|---|---|---|---|---|
| `ACCESSIBILITY.md` | Fill in all 6 checks | `docs/qa/ACCESSIBILITY.md` | new | Your merged Phase 1 and 2 components | Every check recorded with pass/fail and notes | `(read the file on GitHub)` | `docs(qa): add accessibility review` |
| `(no starter)` | Fix failures in your own components | `frontend/src/components/risk/RiskStatus.tsx and frontend/src/components/integrity/IntegrityTimeline.tsx` | modified | Your merged Phase 1 and 2 files | Failures you found are fixed | `cd frontend && npm install && npm run build && npm run lint` | `docs(qa): add accessibility review` |

## Not part of this phase

Do not upload or edit anything else. In particular, never upload:

- the whole repository folder, or any `.zip` file
- this package's `TASK.md`, `START-HERE.md`, `COMMIT-INSTRUCTIONS.md`, `FILE-MANIFEST.md` or `TESTING.md`
- `node_modules/`, `.venv/`, `dist/`, `__pycache__/`, `.DS_Store`
- `.env` files, passwords, tokens, keys
- any dataset file (`.psv`, `.csv`, `.npz`) or anything from `data/`
- model files (`.joblib`, `.pkl`)
