# Kavana Y M · Frontend and UI/UX Engineer

Start with [KAVANA-GITHUB-TUTORIAL.md](KAVANA-GITHUB-TUTORIAL.md). Phase 1 already has a tracked file from your upload. Edit it in place on a fresh branch. The ZIP includes the original starter for reference.

**GitHub:** @kavana305 · **Team repository:** https://github.com/skandamp-sudo/eidolon-vital-x · **Team lead:** Skanda M P (@skandamp-sudo)




> **Package revision r5**, built from commit `579c6afbdae756242536b7c2be382ff9fb05bb08`. **Current official phase: 1.** Phases 2 and 3 are included for reading only; do not commit them until the team lead announces that phase.

Welcome! This package contains everything for **your own** contributions to EIDOLON VITAL-X, a research prototype that estimates early sepsis risk and checks how stable that estimate is when hospital sensors fail. It is not a clinical tool.

## Your work across the three official competition phases

| Official phase | Task | Where it goes in the repository | Instructions |
|---|---|---|---|
| 1 | Risk status component | `frontend/src/components/risk/RiskStatus.tsx` | [PHASE-1/TASK.md](PHASE-1/TASK.md) |
| 2 | Sensor-integrity timeline | `frontend/src/components/integrity/IntegrityTimeline.tsx` | [PHASE-2/TASK.md](PHASE-2/TASK.md) |
| 3 | Accessibility and responsive pass | `docs/qa/ACCESSIBILITY.md + your components` | [PHASE-3/TASK.md](PHASE-3/TASK.md) |

The organizers require **every member to commit their own work in every official phase**. Do each phase's task when that phase opens; the team lead announces the dates.

## What is in this package

- `README.md`: this overview
- `GITHUB-GUIDE.md`: step by step, from accepting the invitation to sending your commit link
- `PHASE-1/`, `PHASE-2/`, `PHASE-3/`: each holds `START-HERE.md`, `TASK.md`, `FILE-MANIFEST.md`, `TESTING.md`, `COMMIT-INSTRUCTIONS.md` and starter files with `TODO` markers

Starter files are **incomplete on purpose**. You write the missing parts yourself. That is what makes the contribution yours.

## One-time setup

1. Install Git (https://git-scm.com/downloads), GitHub Desktop (https://desktop.github.com), and Node.js 22.12 or newer (https://nodejs.org) and VS Code (https://code.visualstudio.com).
2. Clone the repository (see `GITHUB-GUIDE.md`, step 3).
3. In a terminal inside the cloned folder, run `cd frontend`, then:

```bash
npm ci
```

```bash
npm run build
```

```bash
npm run lint
```

The last command must finish without errors. If it doesn't, message the team lead before changing anything.

## How your work fits in

- You only create or edit the files listed in your current `TASK.md`. Everything else belongs to someone else.
- The interfaces you build against are already in the repository (`TASK.md` shows them). The rest of the app keeps working while you build, so no one is blocked.
- After your pull request is merged, the team lead connects your module to the app.

## Rules

- Commit only your own work, from **your own GitHub account** (@kavana305).
- Never upload patient data, `.env` files, passwords or tokens.
- Never use "force push", and never delete or rename anything in the repository settings.
- If you use AI help, follow the organizers' rules on AI assistance and make sure you understand and can explain every line you submit.
- Stuck for more than 30 minutes? Ask the team lead. That's normal and expected.
