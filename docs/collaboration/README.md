# Collaboration guide

## Locked roles

| Member | GitHub | Role | Owns (only they edit) |
|---|---|---|---|
| Skanda M P | @skandamp-sudo | Team lead, architecture, backend, Risk Stability Engine, security, integration | everything not listed below; shared contracts |
| Kavana Y M | @kavana305 | Frontend and UI/UX | `frontend/src/components/risk/**`, `frontend/src/components/integrity/**`, `docs/qa/ACCESSIBILITY.md` |
| Jeevan T G | @jeevan-stack | Machine learning and data | `backend/src/vitalx/core/trend_features.py`, `backend/src/vitalx/evidence/**`, `experiments/**` and their tests |
| Namratha G R | @namrathagr2005 | QA and security | `backend/tests/qa/**`, `docs/qa/**` (except `ACCESSIBILITY.md`) |

Shared contracts change only with agreement from all four members:

- `backend/src/vitalx/contracts.py`
- `backend/src/vitalx/api/schemas.py`
- `frontend/src/api/types.ts`
- `backend/src/vitalx/data/split.py`

## Official competition phases (organizers) vs internal engineering phases

These are **separate** tracks. Internal phases (0A, 0B, 1, …) are listed in [HANDOVER.md](../../HANDOVER.md). The official phases below are when each member must commit their own work.

| Official phase | Dates (from organizer notice) | Kavana (UI) | Jeevan (ML) | Namratha (QA) |
|---|---|---|---|---|
| 1 | _fill in_ | Risk status component | Causal trend features | API input-validation tests |
| 2 | _fill in_ | Sensor-integrity timeline | Challenge utility + bootstrap CIs | Fault-simulation tests |
| 3 | _fill in_ | Accessibility and responsive pass | Reproducibility report | Security and regression suite |

Each package (task, starter files with TODOs, interfaces, acceptance criteria, verification and commit steps) is in `<NAME>/PHASE-n/`. Each person records their own merged commit links in their phase's row; nobody edits another person's entry.

The core app never waits on teammate work. Every teammate module plugs into an existing interface and is optional until merged.

## Guides

- [GITHUB_BEGINNER_GUIDE.md](GITHUB_BEGINNER_GUIDE.md): accept the invite, branch, commit, open a pull request (browser or GitHub Desktop)
- [INTERFACE_CONTRACTS.md](INTERFACE_CONTRACTS.md): data, protocols, API
- [SECURITY_CHECKLIST.md](SECURITY_CHECKLIST.md): controls, pre-push checks, open risks

The same packages are distributed as ZIPs through the team Google Drive. The repository copy is the source of truth.
