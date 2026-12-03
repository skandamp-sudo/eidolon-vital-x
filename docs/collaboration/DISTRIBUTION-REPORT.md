# Distribution report · Transcendence

Redistribute **Kavana r5**. Her tracked Phase 1 destination already exists, and Guard's live inspection now selects a channel and an hour. Kavana's instructions point to a fresh branch, preserve her existing contribution and describe the updated integration points. Source commit `579c6afbdae756242536b7c2be382ff9fb05bb08`. Jeevan and Namratha retain r4.

| Archive | Revision | Files | SHA-256 |
|---|---|---:|---|
| VITAL-X-KAVANA.zip | r5 | 22 | `57fcca5810d2e26107d510616ee23eb457edbcc507e9d736343a4483daf5e4ac` |
| VITAL-X-JEEVAN.zip | r4 | 25 | `a98b6656b1494e8341b6178a6348e2e10f15f656d335792bdea61a8bc232cbe8` |
| VITAL-X-NAMRATHA.zip | r4 | 24 | `45cfcddac8cb27e75cfd103ddaf5273ed11a21f73df10c1c4c2cc7421a281182` |

See the [Kavana package report](KAVANA/DISTRIBUTION-REPORT.md) for the measured starter behavior and archive checks.

## Historical r4 release

# Distribution report · revision r4

Source commit `6eb86f940fb7c59d3be93de17f1fb2fbffd5a7fd`. Redistribute all three packages. The team lead completed cleanup. Each member begins on a fresh implementation branch from current main. The five Phase 1 destinations are vacant. Every source starter is byte-identical to its pre-cleanup version. The tutorials now cover independent implementation and omit the obsolete deletion workflow.

| Archive | Nonempty files | SHA-256 |
|---|---:|---|
| VITAL-X-KAVANA.zip | 22 | `304a25803025013cf4b55f17b71f118f60b5ff70cda06177cf799f5780f2007e` |
| VITAL-X-JEEVAN.zip | 25 | `a98b6656b1494e8341b6178a6348e2e10f15f656d335792bdea61a8bc232cbe8` |
| VITAL-X-NAMRATHA.zip | 24 | `45cfcddac8cb27e75cfd103ddaf5273ed11a21f73df10c1c4c2cc7421a281182` |

The extracted archives matched the canonical documentation and starters. The release scan checked file types, paths, credential patterns and record-shaped identifiers. Clean-snapshot starter checks yielded seven passing Python cases and five expected TS6133 errors in the unfinished RiskStatus component. These starter results do not certify completed contributions.

## Previous releases

# Distribution report · revision r3

Source commit `9b00e843d040521602f05fa5cf7828f9d5da4980`. Redistribute all three ZIPs. Each now includes its own distribution security report. Phase 1 tasks, destinations and acceptance criteria carry forward from r2.

| Archive | Nonempty files | SHA-256 |
|---|---:|---|
| VITAL-X-KAVANA.zip | 21 | `7dcf06722c980dade1bc996a54482eaf9c46671cabb154500430e8e0c283ca65` |
| VITAL-X-JEEVAN.zip | 24 | `2796884c704af3242c047c600a3671f1a65f4ab3f2072bfa100dcea846cfdec6` |
| VITAL-X-NAMRATHA.zip | 23 | `6610665326a2cf30e6e9a4bcb586994bac481e3a9e1ff6409bfe28f1ee5832eb` |

All files were extracted, compared with their source and checked for unexpected file types, credential patterns and patient references. The only record-shaped identifier is the existing validation example. New manifest destinations were vacant. In a clean source archive, the Phase 1 Python starters passed seven tests and the unfinished React starter produced five expected TS6133 errors. These results apply to the distributed starters. Independent implementations remain pending.

## Archived r2 measurements

# Distribution report · revision r2

Built from commit `e3ffc9a` (AESTHESIS redesign) on 2026-12-03. **Current official phase: 1.** Phases 2 and 3 are included for reading only and are marked "do not commit yet".

## Packages

| Member | Current phase | Revision | Files to complete (Phase 1) | Destination | Commit message | Starter verification (measured) | Redistribute? |
|---|---|---|---|---|---|---|---|
| Kavana Y M (@kavana305) | 1 | r2 | `RiskStatus.tsx` | `frontend/src/components/risk/RiskStatus.tsx` | `feat(ui): add RiskStatus component for risk and stability display` | Unfinished starter fails `npm run build` (TS6133 unused names), as expected | **Yes**: threshold, % format, token colours and integration slot changed |
| Jeevan T G (@jeevan-stack) | 1 | r2 | `trend_features.py`, `test_trend_features.py` | `backend/src/vitalx/core/`, `backend/tests/` | `feat(ml): add causal 12h min/max and 6h delta trend features` | 2 starter tests pass | **Yes**: Phase 2 contract now matches the evaluation runner |
| Namratha G R (@namrathagr2005) | 1 | r2 | `__init__.py`, `test_api_validation.py` | `backend/tests/qa/` | `test(qa): add API and schema input-validation tests` | 5 starter tests pass | **Yes**: `patient_ref` also accepts `SYN-###`; `threshold` optional |

Later phases, measured at r2: Kavana P2 fails the build (TS6133), as expected. Jeevan P2 has 1 failing and 1 passing starter test, as expected, and `test_evaluate.py` passes with the starter present. Namratha P2 has 6 passing and P3 has 1 passing. Jeevan P3 was not run (it needs the dataset). Kavana P3 is a template.

## ZIPs

| File | SHA-256 |
|---|---|
| `~/Desktop/VITAL-X-TEAM-DISTRIBUTION/VITAL-X-KAVANA.zip` | `e66c7345415589e1ecf2e3ceed7473acf8101fbc020bcc59850374b8b2f31c78` |
| `~/Desktop/VITAL-X-TEAM-DISTRIBUTION/VITAL-X-JEEVAN.zip` | `9686c70282708f6040f39089043dbaaa717c113b439db7dac2ec18fbfe085ae0` |
| `~/Desktop/VITAL-X-TEAM-DISTRIBUTION/VITAL-X-NAMRATHA.zip` | `1912fb14f8e8dbdfa8e69101b69bbad5a5472104662817501a2fe861d236b42c` |

## Checks performed

- Extracted all three ZIPs to a temporary folder: 65 files; every phase has non-empty `START-HERE`, `TASK`, `FILE-MANIFEST`, `TESTING` and `COMMIT-INSTRUCTIONS`; no empty files.
- Every destination path was checked against the repository at `e3ffc9a`. None exists yet, so there are no ownership conflicts. Missing folders (`components/risk`, `components/integrity`, `tests/qa`, `docs/qa`) are created by the upload.
- Python starters pass `py_compile`. Starters were run in a clean worktree, with the results above.
- Scan: no `.git`, `.env`, `.psv`/`.csv`/`.npz`, model files, binaries, `.DS_Store`, keys or tokens. The only ID-shaped string is the format example `A-p000001` in a validation test.

## Changed interfaces since r1

- `PatientRef` accepts `^(?:[AB]-p\d{6}|SYN-\d{3})$`. `StabilityRequest.threshold` is optional (default: the policy threshold).
- `GET /api/lab/scenarios` also returns `bounds` and `measurements`. New read-only routes are `/api/evidence/summary` and `/api/guard/config`.
- Frontend: colour tokens in `index.css`, `useApp()` in `state/context.ts`, and integration slots in Monitor (RiskStatus) and Guard (IntegrityTimeline).

## Outstanding integration issues

- Top-level `VITAL-X-KAVANA/`, `VITAL-X-NAMRATHA/` and `eidolon-vital-x/` folders from PRs #1–#3 are misplaced uploads. Their authors should remove them in their own commits.
- PRs #1–#3 contain no working Phase 1 implementation yet. Correction comments have not been posted on GitHub; that is the operator's decision.
