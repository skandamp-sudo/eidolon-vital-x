# Namratha G R · Quality Assurance and Security Engineer

Start with [NAMRATHA-GITHUB-TUTORIAL.md](NAMRATHA-GITHUB-TUTORIAL.md). The team lead completed repository cleanup.

**GitHub:** @namrathagr2005 · **Team repository:** https://github.com/skandamp-sudo/eidolon-vital-x · **Team lead:** Skanda M P (@skandamp-sudo)




> **Package revision r4**, built from commit `6eb86f940fb7c59d3be93de17f1fb2fbffd5a7fd`. **Current official phase: 1.** Phases 2 and 3 are included for reading only; do not commit them until the team lead announces that phase.

Welcome! This package contains everything for **your own** contributions to EIDOLON VITAL-X, a research prototype that estimates early sepsis risk and checks how stable that estimate is when hospital sensors fail. It is not a clinical tool.

## Your work across the three official competition phases

| Official phase | Task | Where it goes in the repository | Instructions |
|---|---|---|---|
| 1 | API input-validation tests | `backend/tests/qa/test_api_validation.py` | [PHASE-1/TASK.md](PHASE-1/TASK.md) |
| 2 | Sensor-failure simulation tests | `backend/tests/qa/test_fault_simulation.py` | [PHASE-2/TASK.md](PHASE-2/TASK.md) |
| 3 | Security and regression suite + review | `backend/tests/qa/test_security_regression.py + docs/qa/SECURITY_REVIEW.md` | [PHASE-3/TASK.md](PHASE-3/TASK.md) |

The organizers require **every member to commit their own work in every official phase**. Do each phase's task when that phase opens; the team lead announces the dates.

## What is in this package

- `README.md`: this overview
- `GITHUB-GUIDE.md`: step by step, from accepting the invitation to sending your commit link
- `PHASE-1/`, `PHASE-2/`, `PHASE-3/`: each holds `START-HERE.md`, `TASK.md`, `FILE-MANIFEST.md`, `TESTING.md`, `COMMIT-INSTRUCTIONS.md` and starter files with `TODO` markers

Starter files are **incomplete on purpose**. You write the missing parts yourself. That is what makes the contribution yours.

## One-time setup

1. Install Git (https://git-scm.com/downloads), GitHub Desktop (https://desktop.github.com), and Python 3.12 (https://www.python.org/downloads/), uv (https://docs.astral.sh/uv/getting-started/installation/) and VS Code.
2. Clone the repository (see `GITHUB-GUIDE.md`, step 3).
3. In a terminal inside the cloned folder, run `cd backend`, then:

```bash
uv sync
```

```bash
uv run pytest
```

The last command must finish without errors. If it doesn't, message the team lead before changing anything.

## How your work fits in

- You only create or edit the files listed in your current `TASK.md`. Everything else belongs to someone else.
- The interfaces you build against are already in the repository (`TASK.md` shows them). The rest of the app keeps working while you build, so no one is blocked.
- After your pull request is merged, the team lead connects your module to the app.

## Rules

- Commit only your own work, from **your own GitHub account** (@namrathagr2005).
- Never upload patient data, `.env` files, passwords or tokens.
- Never use "force push", and never delete or rename anything in the repository settings.
- If you use AI help, follow the organizers' rules on AI assistance and make sure you understand and can explain every line you submit.
- Stuck for more than 30 minutes? Ask the team lead. That's normal and expected.
