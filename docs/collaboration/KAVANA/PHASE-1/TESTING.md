<!-- package KAVANA revision r5, source commit 579c6afbdae756242536b7c2be382ff9fb05bb08 -->
# Testing · Kavana · Official Phase 1

Run these from the root of your cloned repository, **after** completing the existing tracked file.

### Build and lint

```bash
cd frontend && npm install && npm run build && npm run lint
```

Expected: Both finish without errors.

### Look at it

```bash
cd frontend && npm run dev
```

Expected: Open http://127.0.0.1:5173 and check the 5 cases from TASK.md (temporary preview, removed before committing).

## Before you finish

At r5 the tracked app builds and lints. Its display logic still contains TODOs. In an isolated copy, replacing it with the original ZIP starter gives five TS6133 diagnostics. Implement and check the five visual states in the tracked file.

Your finished work must make every command above pass. If something fails and you can't tell why within 30 minutes, send the team lead the full output.
