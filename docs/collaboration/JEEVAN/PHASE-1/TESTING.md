<!-- package JEEVAN revision r3, source commit 9b00e843d040521602f05fa5cf7828f9d5da4980 -->
# Testing · Jeevan · Official Phase 1

Run these from the root of your cloned repository, **after** copying your files into their destinations.

### Your tests

```bash
cd backend && uv sync && uv run pytest tests/test_trend_features.py -v
```

Expected: All pass.

### Whole suite and checks

```bash
cd backend && uv run pytest && uv run ruff check src tests && uv run mypy
```

Expected: All pass, ruff and mypy report no issues.

## Before you finish

Measured at r2: the starter's 2 example tests pass. The tests you add in the TODOs will fail until trend_features() is implemented; that is expected.

Your finished work must make every command above pass. If something fails and you can't tell why within 30 minutes, send the team lead the full output.
