# Contribution plan

Team EIDOLON has four members: the operator leads core engineering and three teammates own the UI, ML and QA tracks. The tracks, file ownership, task lists, acceptance checks and Git workflow are in [collaboration/README.md](collaboration/README.md).

Principles:

- Every member contributes, in their own commits, in each of the organizers' three official phases. These are tracked in the collaboration README, separately from internal engineering phases.
- Commits are made only by the person who did the work, under their own identity. AI-assisted commits by the operator carry a `Co-Authored-By` trailer.
- No force-pushes, history rewrites, amended published commits or altered timestamps.
- Shared contracts (`vitalx/contracts.py`, `frontend/src/api/types.ts`) and `vitalx/data/split.py` change only with agreement from all four members, because a change invalidates other people's work or every result.
- Never commit data, credentials, `.env` files, model binaries or generated artifacts.
