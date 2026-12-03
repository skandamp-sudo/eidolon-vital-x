<!-- package KAVANA revision r4, source commit 6eb86f940fb7c59d3be93de17f1fb2fbffd5a7fd -->
# File manifest · Kavana · Official Phase 1

Every path below was checked against the repository at commit `6eb86f940fb7c59d3be93de17f1fb2fbffd5a7fd`. Folders that don't exist yet are created by your upload.

| Local file (in this folder) | Required work | Exact destination in the repository | New or modified | Depends on | Acceptance | Verify with | Commit message |
|---|---|---|---|---|---|---|---|
| `RiskStatus.tsx` | Complete TODO 1 to 3 | `frontend/src/components/risk/RiskStatus.tsx` | new | `StabilityVerdict` in frontend/src/api/types.ts; colour tokens in frontend/src/index.css | 5 cases in TASK.md render correctly in both themes; no green, no "safe" | `cd frontend && npm install && npm run build && npm run lint` | `feat(ui): add RiskStatus component for risk and stability display` |

## Not part of this phase

Do not upload or edit anything else. In particular, never upload:

- the whole repository folder, or any `.zip` file
- this package's `TASK.md`, `START-HERE.md`, `COMMIT-INSTRUCTIONS.md`, `FILE-MANIFEST.md` or `TESTING.md`
- `node_modules/`, `.venv/`, `dist/`, `__pycache__/`, `.DS_Store`
- `.env` files, passwords, tokens, keys
- any dataset file (`.psv`, `.csv`, `.npz`) or anything from `data/`
- model files (`.joblib`, `.pkl`)
