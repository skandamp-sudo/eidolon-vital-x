<!-- package NAMRATHA revision r2, source commit e3ffc9a -->
# Testing · Namratha · Official Phase 2

Run these from the root of your cloned repository, **after** copying your files into their destinations.

### Your tests

```bash
cd backend && uv sync && uv run pytest tests/qa -v
```

Expected: All pass.

### Whole suite and checks

```bash
cd backend && uv run pytest && uv run ruff check src tests && uv run mypy
```

Expected: All pass.

## Before you finish

Measured at r2: the starter's 6 example tests pass (with the Phase 1 `tests/qa/__init__.py` in place). You add the remaining cases from TASK.md.

Your finished work must make every command above pass. If something fails and you can't tell why within 30 minutes, send the team lead the full output.
