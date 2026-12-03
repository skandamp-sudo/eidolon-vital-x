<!-- package KAVANA revision r4, source commit 6eb86f940fb7c59d3be93de17f1fb2fbffd5a7fd -->
# File manifest · Kavana · Official Phase 2

Every path below was checked against the repository at commit `6eb86f940fb7c59d3be93de17f1fb2fbffd5a7fd`. Folders that don't exist yet are created by your upload.

| Local file (in this folder) | Required work | Exact destination in the repository | New or modified | Depends on | Acceptance | Verify with | Commit message |
|---|---|---|---|---|---|---|---|
| `IntegrityTimeline.tsx` | Complete every TODO | `frontend/src/components/integrity/IntegrityTimeline.tsx` | new | `IntegrityFlag` in frontend/src/api/types.ts | 0, 1 and about 300 flags work; observed vs simulated visible without colour | `cd frontend && npm install && npm run build && npm run lint` | `feat(ui): add IntegrityTimeline for observed and simulated flags` |

## Not part of this phase

Do not upload or edit anything else. In particular, never upload:

- the whole repository folder, or any `.zip` file
- this package's `TASK.md`, `START-HERE.md`, `COMMIT-INSTRUCTIONS.md`, `FILE-MANIFEST.md` or `TESTING.md`
- `node_modules/`, `.venv/`, `dist/`, `__pycache__/`, `.DS_Store`
- `.env` files, passwords, tokens, keys
- any dataset file (`.psv`, `.csv`, `.npz`) or anything from `data/`
- model files (`.joblib`, `.pkl`)
