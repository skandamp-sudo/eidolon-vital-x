<!-- package KAVANA revision r3, source commit 9b00e843d040521602f05fa5cf7828f9d5da4980 -->
# Testing · Kavana · Official Phase 2

Run these from the root of your cloned repository, **after** copying your files into their destinations.

### Build and lint

```bash
cd frontend && npm install && npm run build && npm run lint
```

Expected: Both finish without errors.

## Before you finish

Measured at r2: the unfinished starter makes `npm run build` FAIL with TypeScript error TS6133 ('SYMBOL' declared but never read). Expected until your TODOs use it.

Your finished work must make every command above pass. If something fails and you can't tell why within 30 minutes, send the team lead the full output.
