# Collaboration guide

The operator (@skandamp-sudo) leads core engineering: the data foundation, the shared contracts, API integration and release checkpoints. Three teammates own independent tracks, each built against fixed interfaces so nobody blocks anyone else.

| Track | Guide | Owner (team assigns) | Owns |
|---|---|---|---|
| UI | [UI_TASKS.md](UI_TASKS.md) | _TBD_ | `frontend/src/workspaces/**`, `frontend/src/components/**` |
| ML | [ML_TASKS.md](ML_TASKS.md) | _TBD_ | `backend/src/vitalx/core/**`, `backend/src/vitalx/guard/**`, `experiments/**` |
| QA | [QA_TASKS.md](QA_TASKS.md) | _TBD_ | `backend/tests/qa/**`, `frontend/src/**/*.test.ts(x)`, `docs/qa/**` |
| Core (operator) | n/a | @skandamp-sudo | `backend/src/vitalx/data/**`, `vitalx/api/**`, `vitalx/contracts.py`, `vitalx/lab/**`, `frontend/src/api/**` |

Shared contracts are in [INTERFACE_CONTRACTS.md](INTERFACE_CONTRACTS.md). A change to them needs agreement from all four members.

Repository collaborators: skandamp-sudo (admin), jeevan-stack, kavana305 and namrathagr2005 (write). The team decides who takes which track and records it in the table above, in a commit by each person.

## Competition phases vs engineering phases

The organizers' three official competition phases are tracked separately from internal engineering phases (0A, 0B, 1, ...). **Every member must contribute in each official phase.**

| Official phase | Dates (fill from organizer notice) | Operator | UI | ML | QA |
|---|---|---|---|---|---|
| 1 | _TBD_ | | | | |
| 2 | _TBD_ | | | | |
| 3 | _TBD_ | | | | |

Each person fills in their own cell with links to their merged pull requests. Nobody fills in another person's cell.

## Git workflow

```bash
git clone https://github.com/skandamp-sudo/eidolon-vital-x.git
```

```bash
cd eidolon-vital-x && git rev-parse --show-toplevel
```

The second command must print the `eidolon-vital-x` folder. Never run git from your home directory.

```bash
git config user.name "Your Name"
```

```bash
git config user.email "<your GitHub noreply email>"
```

```bash
git switch -c ui/monitor-timeline
```

Use the `<track>/<short-task>` branch pattern. After your changes, run your track's verification commands, then:

```bash
git add <only your files> && git status
```

```bash
git commit -m "feat(ui): monitor timeline skeleton"
```

```bash
git push -u origin ui/monitor-timeline
```

Open a pull request into `main`. Another member reviews it before merge.

Rules:

- Commit only your own work, under your own identity.
- Never force-push, rebase published branches, or amend pushed commits.
- Never commit `data/`, `.env` files, model files, `node_modules` or `.venv`.
- Pull `main` before starting each task: `git switch main && git pull --ff-only`.
- If you need a contract change, open an issue and do not edit `contracts.py` or `frontend/src/api/types.ts` in your pull request.

## Setup

See the repository [README](../../README.md). Teammates need the raw dataset only for ML work. UI and QA work can use synthetic fixtures (`backend/tests/conftest.py`) and the `/api/dataset/*` endpoints.
