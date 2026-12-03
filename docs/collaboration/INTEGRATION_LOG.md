# Integration log

Each incoming contribution is reviewed here for correctness, security, temporal leakage and architectural fit before it is wired into the application. Teammates' commits are never rewritten. Corrections come as new commits from their authors.

## 2026-12-03 review (main at `92a62c0`)

### Jeevan T G: PR #1 `jeevan/phase1-trend-features`

| Item | Finding |
|---|---|
| Commit | `7c9cce8b16aca88dac563be8ff185feea67a50e5`, author Jeevan T G; merged by jeevan-stack as `e7e2768` |
| Files | 54 files under a new top-level folder `eidolon-vital-x/` |
| Content | A copy of the repository as of commit `562f66a` (Phase 0B), with Windows CRLF line endings. Ignoring line endings, it is identical to that commit. |
| Expected (Phase 1 task) | `backend/src/vitalx/core/trend_features.py` and `backend/tests/test_trend_features.py` |
| Trend features present | **No.** There is no trend-feature code anywhere in the commit. |
| Security | No credentials, `.env` files, model binaries or patient data found. |
| Leakage | Not applicable (no feature code). |
| Effect on the app | None: the folder is outside the paths that tests, lint, type checks and the build use. All checks pass on `8a3ea31`. |
| Status | **Not integrated: needs correction.** |

Correction requested:
1. In a new commit on a new branch, delete the `eidolon-vital-x/` folder (it duplicates old code and will confuse readers and search).
2. Add the two Phase 1 files at the paths above, following `docs/collaboration/JEEVAN/PHASE-1/TASK.md`. Run `assert_causal` on the new features.
3. Set `git config core.autocrlf input` (Windows) so files keep LF line endings.
4. Open a pull request and wait for review before merging.

### Kavana Y M: PR #2 `kavana/phase1-risk-status`

| Item | Finding |
|---|---|
| Commit | `26c6039fbd5fe46765255a483f53718bd6e711cf`, author kavana305; merged by kavana305 as `8a3ea31` |
| Files | 8 files under a new top-level folder `VITAL-X-KAVANA/`: the distributed task package |
| `RiskStatus.tsx` | Identical to the starter. All five TODOs are open: `formatPercent` returns `''`, and the message and tone are empty. |
| `IntegrityTimeline.tsx` | Identical to the Phase 2 starter |
| Expected (Phase 1 task) | One file: `frontend/src/components/risk/RiskStatus.tsx`, with the TODOs completed |
| Security | No credentials or data. The package's own guide files are now public in the repository; they contain no secrets. |
| Effect on the app | None: the folder is outside `frontend/src`, so the build and type checks pass. |
| Status | **Not integrated: needs correction.** |

Correction requested:
1. In a new commit on a new branch, move your work to `frontend/src/components/risk/RiskStatus.tsx` and complete TODO 1–5 (`docs/collaboration/KAVANA/PHASE-1/TASK.md`).
2. Delete the `VITAL-X-KAVANA/` folder from the repository in the same pull request.
3. Run `npm run build` and `npm run lint` in `frontend/` before pushing.
4. Open a pull request and wait for review before merging.
5. Integration point when ready: `frontend/src/workspaces/monitor/MonitorWorkspace.tsx` has a marked inline readout that `RiskStatus` replaces.

### Namratha G R: PR #3 `namratha/phase1-api-validation-tests`

| Item | Finding |
|---|---|
| Commit | `61c4ddb855c6e3581f39d9674b9871cea95d9b03`, author namrathagr2005; merged by namrathagr2005 as `92a62c0` |
| Files | 10 files under a new top-level folder `VITAL-X-NAMRATHA/`: the distributed task package |
| `test_api_validation.py` | Identical to the starter: TODO 1–10 open, so only the starter's three tests exist |
| Phase 2 and 3 starters | Also identical to the starters; `SECURITY_REVIEW.md` is the blank template |
| Expected (Phase 1 task) | `backend/tests/qa/__init__.py` and `backend/tests/qa/test_api_validation.py`, with all TODOs completed |
| Security | No credentials or data |
| Effect on the app | None: the folder is outside `backend/tests`, so pytest does not collect it |
| Status | **Not integrated: needs correction.** |

Correction requested:
1. In a new commit on a new branch, put the two files at `backend/tests/qa/` and complete TODO 1–10 (`docs/collaboration/NAMRATHA/PHASE-1/TASK.md`). Note that `StabilityRequest.threshold` is now optional (`None` means the model's policy threshold), but out-of-range values are still rejected.
2. Delete the `VITAL-X-NAMRATHA/` folder in the same pull request.
3. Run `uv run pytest tests/qa`, `uv run ruff check tests` and `uv run mypy` in `backend/` before pushing.
4. Open a pull request and wait for review before merging.

### Common cause

All three pull requests committed the unzipped package folder to the repository root instead of copying one starter file to its destination. Step 4 of each GITHUB-GUIDE says to unzip the package outside the repository; step 5.3 names the destination folder. Before committing, GitHub Desktop's **Changes** list should show only the destination paths from the TASK table.

## Process note

All three pull requests were merged by their authors without review, because `main` has no branch protection. Enabling "Require a pull request review before merging" on `main` would stop unreviewed merges. It is an operator decision and has not been changed.


## Team-lead cleanup after b1c4815

The three historic PRs and Jeevan's subsequent direct uploads remain in Git history. The authorized cleanup removed 54 files matching the old project at 562f66a, eight Kavana package files matching the original distribution, and ten Namratha package files. Two wording corrections in Namratha's copied task sheets already appear in the canonical task sheets. Jeevan's two later uploads at the assigned paths matched the distributed starters after line-ending normalization and had no production importers. Current contributor work begins from the canonical Phase 1 starters. The preceding deletion requests have been fulfilled by the team lead.
