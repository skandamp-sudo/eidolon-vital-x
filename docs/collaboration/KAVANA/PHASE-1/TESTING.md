<!-- package KAVANA revision r4, source commit 6eb86f940fb7c59d3be93de17f1fb2fbffd5a7fd -->
# Testing · Kavana · Official Phase 1

Run these from the root of your cloned repository, **after** copying your files into their destinations.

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

Measured at r2: the unfinished starter makes `npm run build` FAIL with TypeScript error TS6133 ('formatPercent', 'threshold', 'unavailable', 'unstable' declared but never read). This is expected and disappears once your TODOs use them.

Your finished work must make every command above pass. If something fails and you can't tell why within 30 minutes, send the team lead the full output.
