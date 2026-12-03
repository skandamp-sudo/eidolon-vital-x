<!-- package JEEVAN revision r3, source commit 9b00e843d040521602f05fa5cf7828f9d5da4980 -->
# Testing · Jeevan · Official Phase 3

Run these from the root of your cloned repository, **after** copying your files into their destinations.

### The check

```bash
cd backend && uv run python ../experiments/check_reproducibility.py
```

Expected: Exit code 0 and a match message.

## Before you finish

Not run at r2 (it needs the full dataset on your machine). It syntax-checks cleanly. Never commit the data.

Your finished work must make every command above pass. If something fails and you can't tell why within 30 minutes, send the team lead the full output.
