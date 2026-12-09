# Handover

The state of the project for the next engineer or agent (including a future Codex takeover). Read this, then [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/RESEARCH_PROTOCOL.md](docs/RESEARCH_PROTOCOL.md).

## SYNAPSE operator checkpoint · 3 December 2026

Open the [local preview](http://127.0.0.1:4173) and select Temperature on the Overview orbit. Monitor and Guard follow that channel and hour. The [investigation guide](docs/design/synapse/README.md) records the controls, exact three-scenario comparison, failure recovery, Intel browser checks and screenshots. The [recording](docs/design/synapse/investigation.webm) contains the synthetic case and aggregate evidence. Local branch `recovery/pre-synapse` preserves Genesis at `d28dd6f1bc4958f62413eee068f2fd9ac4beaa3e`.

## Genesis operator checkpoint · 3 December 2026

Open [the running local console](http://127.0.0.1:4173). **Monitor** opens the full-body atlas. Select **Side view** or **Rear view**, inspect a channel, then press **Play** to advance the recorded hour. **Guard** shares the hour and adds cell-level missingness and integrity inspection. In **Lab**, **Fullscreen landscape** expands the 36 returned fault scores. Changing the hour preserves the camera and fetches that hour’s panel. **Judge experience** now includes the interactive anatomy in scene three.

The [visual gallery](docs/design/genesis/index.html) contains 12 inspected laptop screenshots. The [gallery notes](docs/design/genesis/README.md) document geometry provenance, evaluation checks and the measured cases. Daylight is the default on a fresh profile. The operator’s chosen theme persists.

The local Intel UHD Graphics 630 rendered the atlas in Chrome. Five fresh browser contexts gave median times of 248 ms to the Overview prediction, 108 ms from applying the fault to the reduced-motion verdict, and 820 ms from expanding the panel to its scenario details. The normal-flow run recorded zero browser errors and CSP violations. Regression checks passed 129 backend tests with six warnings, frontend lint, TypeScript and the production build. Both themes passed all six workspaces at 375 pixels. Forced WebGL loss of availability at startup selected the 2D views. Physical venue lighting, sustained GPU frame rate and Safari on this build remain unmeasured.

## PRISM operator checkpoint · 3 December 2026

Open the [local production preview](http://127.0.0.1:4173). From Overview, select **Signature experiment**, then **Apply temperature under-read**. The last observed temperature in the fault window was at hour 45. It changes from 38.40 °C to 32.64 °C. Both hour-48 temperature fields are missing. The frozen model’s hour-48 risk moves from 3.707% to 1.113%, crossing the 1.664% threshold. **Explore all 36 faults** opens the panel. Select a point or a matrix cell to inspect its returned prediction and paired measurements. **Repeat experiment** issues a fresh request. **Skip reveal** and reduced motion show the returned result immediately.

For a guided presentation, choose **Judge experience**. Left and right arrows navigate, **P** pauses and **Escape** exits. The [offline presentation](docs/submission/presentation.html) contains 12 slides. The [original Overview](docs/design/prism/overview-before.jpg), [updated Overview](docs/design/prism/overview-after.jpg), [desktop view](docs/design/prism/overview-desktop.jpg), [dark theme](docs/design/prism/overview-dark.jpg), [signature](docs/design/prism/signature.jpg) and [landscape](docs/design/prism/landscape.jpg) are captured from the local application.

The conceptual core communicates application state. The patient atlas is illustrative. The signal traces, risk scores and threshold crossings use returned values. PRISM changes the interface only. The frozen model, original policy and recorded scientific comparisons at checkpoint `d3e91bb` retain their original provenance. [Equilibrium results](docs/EQUILIBRIUM-RESULTS.md)

**Release verification.** The backend regression suite passed 129 tests with six warnings. Frontend lint, TypeScript and the production build passed. Chrome exercised all six workspaces, the 36-scenario response, hour navigation, both themes, reduced motion, retry after an API error, and the 2D fallback with WebGL disabled. The nine-stage walkthrough was exercised at widths of 375, 768, 1280 and 1440 pixels in both themes. Pause retained the selected hour and fault and stopped Lab requests. Normal-flow browser checks recorded zero console errors or CSP violations.

Across five fresh Chrome contexts on the prepared Mac, median navigation to an available Overview prediction took **280 ms**. With reduced motion or an operator skip, median click to signature verdict took **147 ms**, and median click to the 36-scenario detail panel took **754 ms**. These timings include local API and rendering work. Sustained GPU frame rate, Safari on this build, and readability under venue lighting remain unmeasured.

## Omega release

Start with [FINAL-SUBMISSION.md](docs/submission/FINAL-SUBMISSION.md) and the [seven-minute operator walkthrough](docs/submission/JUDGE-WALKTHROUGH.md). Engineering checkpoint `39315f4` adds the 24-stay calibration comparison and the streamed request limit. Equilibrium completed the joint evaluation. The private ledger is sealed. [Equilibrium results](docs/EQUILIBRIUM-RESULTS.md) The local demo uses the same model and private calibration sample. See [reproduction instructions](REPRODUCIBILITY.md) and [security audit](SECURITY-AUDIT.md).

## Operator checkpoint · 3 December 2026

Open the local production preview at `http://127.0.0.1:4173` and choose **Judge experience**. The nine-stage sequence, three reproducible cases and exact restart commands are in [ROUND-1-DEMO.md](docs/submission/ROUND-1-DEMO.md). For the fastest demonstration, choose **Signature experiment**, apply the temperature under-read and explore the 36 faults. The **Fault designer** tab contains the original custom single-fault controls.

The recovery branch `recovery/pre-transcendence` points to `834bfc9a28a03bdf2061ff1cd1e802eddfabb423`, including Kavana's move of the unfinished RiskStatus component. The visual release uses the same local model, backend and frozen protocols. Full checkpoint details, browser measurements and verification limits are in the [interface verification record](docs/design/TRANSCENDENCE.md).

## Team (locked roles)

| Member | GitHub | Role |
|---|---|---|
| Skanda M P | skandamp-sudo | Team lead, architecture, backend, Risk Stability Engine, security, integration |
| Kavana Y M | kavana305 | Frontend and UI/UX |
| Jeevan T G | jeevan-stack | Machine learning and data |
| Namratha G R | namrathagr2005 | QA and security |

Teammates' official-phase tasks are in `docs/collaboration/<NAME>/PHASE-n/`. **Do not implement those files for them.** Their commits must be their own.

## Engineering phases

| Internal phase | Status |
|---|---|
| 0A foundation | Done: repo, Python 3.12 venv (uv), FastAPI, React + TS + Tailwind |
| 0B data genesis | **Done:** 40,336 official files verified, 0 ingestion issues, 70/15/15 patient split (0 overlap, reproducible), dataset API, statistics in [docs/DATASET.md](docs/DATASET.md) |
| 1 ML, integrity and stability foundations | **Done (development stage).** Both baselines fitted on the full train partition and calibrated on the calibration partition. HGB selected by train CV. Threshold and stability policy derived on calibration. Evaluation protocol frozen in [docs/EVALUATION_PROTOCOL.md](docs/EVALUATION_PROTOCOL.md). **The test partition is untouched.** |
| 2 Vertical slice (MONITOR + LAB) | **Done.** Localhost dashboard: synthetic and historical replay, risk trajectory, vitals with GUARD flags, fault panel, stability verdict, empirical range, per-measurement sensitivity, baseline vs fault comparison. |
| 3 AESTHESIS (interface redesign) | **Done (e3ffc9a).** Light clinical theme plus validated dark mode, token-based CSS (`frontend/src/index.css`), collapsible shell, all five workspaces plus an Overview. Read-only `/api/evidence/summary` and `/api/guard/config`; scenario panel publishes simulator bounds. Checked at 1440/1280/1024/768/375 px in both themes: no horizontal overflow; no console errors or CSP violations under `vite preview`; backend-down state shows the start command and a retry. Safari smoke test **not run** (interrupted at the permission prompt). Screenshots: `docs/design/screenshots/` (synthetic cases only; the dark-theme baseline screenshots stay local because they list record IDs with labels). |

The organizers' three **official competition phases** are tracked separately in [docs/collaboration/README.md](docs/collaboration/README.md).

Teammate contribution reviews are in [docs/collaboration/INTEGRATION_LOG.md](docs/collaboration/INTEGRATION_LOG.md). Main also contains PRs #4–6 and Kavana's subsequent move at `834bfc9`. Kavana's component and Jeevan's experimental features still contain implementation TODOs. The visual release makes Kavana's inactive starter compile while preserving her unfinished logic and the existing Monitor assessment. The tracked QA destination contains an initializer. The teammate-owned Phase 1 work remains subject to independent implementation and review.

## Code map

| Path | What it does |
|---|---|
| `backend/src/vitalx/data/` | schema, acquire (S3 + MD5), ingest (validated), split (seed 42), features (predictor boundary), causality checker, pipeline |
| `backend/src/vitalx/core/` | `features.py` (causal-v1, 82 features), `config.py` (hashed experiment config), `models.py` (LR / HGB pipelines, Calibrator, TrainedModel), `train.py` (CV in train, calibrate, gated holdout), `artifacts.py` (guarded save/load), `metrics.py` |
| `backend/src/vitalx/guard/engine.py` | Missing, stale, frozen, implausible, abrupt-change and drift detectors; configurable; observed-origin flags only |
| `backend/src/vitalx/lab/faults.py` | Dropout, stale, scale, drift, spike faults; bounded params, deterministic copies |
| `backend/src/vitalx/lab/stability.py` | Risk Stability Engine: baseline vs scenarios, empirical range (not a CI), measurement ranking, threshold crossing, verdict; time-budgeted |
| `backend/src/vitalx/core/policy.py` | Calibration-derived alert threshold (80% hour-level sensitivity) and instability margin (q95 of hourly risk change) |
| `backend/src/vitalx/lab/scenarios.py`, `lab/synthetic.py` | Default 36-fault panel with a rationale for each fault; two explicitly synthetic demo cases |
| `backend/src/vitalx/api/predict.py` | `GET /api/core/model`, `/api/monitor/patients`, `/api/monitor/timeline`, `/api/lab/scenarios`; `POST /api/core/predict`, `/api/lab/stability`, `/api/lab/perturb`. Model chosen by `VITALX_ACTIVE_MODEL` (an ID, checksum-verified). Historical replay serves **calibration-partition patients only** (never train, never test) and returns six monitored vitals, risk and flags: no files, labs or demographics |
| `backend/src/vitalx/api/` | `app.py`, `dataset.py` (status/summary), `security.py` (CORS, headers, CSP, 64 KiB cap, generic 500s), `schemas.py` (strict request models) |
| `backend/src/vitalx/api/workspace.py` | Read-only `GET /api/evidence/summary` (recorded results, model metadata keys, protocol checksum; never unpickles a model) and `GET /api/guard/config` |
| `frontend/src/` | `App.tsx` shell; `state/` (`AppState.tsx` provider, `context.ts` `useApp`, `load.ts` `useLoad`/routes); `components/ui/kit.tsx` (Button, Pill, Notice, Metric, Section…), `components/shell/PatientDrawer.tsx`; `workspaces/{overview,monitor,guard,core,lab,evidence}/`; `charts/TimeChart.tsx` (hand-written SVG, synced crosshair, tweened transitions; no chart library); `index.css` design tokens. **Integration slots** for Kavana are marked in `MonitorWorkspace.tsx` (RiskStatus) and `GuardWorkspace.tsx` (IntegrityTimeline). |
| `backend/src/vitalx/contracts.py`, `frontend/src/api/types.ts` | Shared contracts; change both together |

## Commands

```bash
cd backend && uv sync && uv run pytest && uv run ruff check src tests && uv run mypy
```

```bash
cd frontend && npm install && npm run build && npm run lint
```

```bash
cd backend && PYTHONPATH=src uv run python -m vitalx.data.acquire && PYTHONPATH=src uv run python -m vitalx.data.pipeline
```

The third command rebuilds the data: about 8 minutes of download plus 90 seconds of processing.

Fit, calibrate and derive policy (about 3–4 minutes per model, peak 2–3 GB; test is never read):

```bash
cd backend && PYTHONPATH=src uv run python -m vitalx.core.train --model hgb --train-fraction 1.0 --calibrate --save
```

```bash
cd backend && PYTHONPATH=src uv run python -m vitalx.core.policy --model-id hgb-fa94417d2666aacf
```

For Round 1 use [ROUND-1-DEMO.md](docs/submission/ROUND-1-DEMO.md) for calibration-isolated startup and the verified Chrome sequence.

Start the general development demo (two terminals, localhost only, no authentication):

```bash
cd backend && VITALX_ACTIVE_MODEL=hgb-fa94417d2666aacf PYTHONPATH=src uv run uvicorn vitalx.api.app:app --app-dir src --host 127.0.0.1 --port 8000
```

```bash
cd frontend && npm run dev
```

Open http://127.0.0.1:5173. For the production build under the strict CSP, use `npm run build && npm run preview` (port 4173). Synthetic cases work without the dataset; historical replay needs the prepared data and the model artifact, both local and gitignored.

`PYTHONPATH=src` is needed because the repo sits in an iCloud-managed folder, where macOS hides `.pth` files and breaks editable installs. pytest sets it itself.

## Rules that must not break

1. `SepsisLabel` is used as published (already t ≥ t_sepsis − 6 h). Never shift it.
2. Fit on `train` only. Calibrate on `calibration` only. Evaluate on `test` once per frozen model, through `evaluate_holdout(..., i_understand_this_uses_the_test_set=True)`.
3. Features at hour t use rows ≤ t. Run `assert_causal` on any new feature or model.
4. The stability range is empirical sensitivity over tested scenarios, **not a confidence interval**. `risk_unavailable` is never low risk.
5. GUARD flags never assert a sensor is defective. LAB output is always `simulated`.
6. Never commit `data/`, `models/`, `.env` files or credentials. Push normally only; never force-push. Never touch `~/.git` (the home folder is itself a git repo).

## Development model results (no test data)

Full detail, checksums and the frozen test protocol are in [docs/EVALUATION_PROTOCOL.md](docs/EVALUATION_PROTOCOL.md).

| | Logistic | HGB (selected) |
|---|---|---|
| Train CV AUROC, 3 patient-grouped folds (mean) | 0.790 | **0.820** |
| Train CV AUPRC (mean; base rate ~0.018) | 0.081 | **0.095** |
| Calibration partition, uncalibrated AUROC / AUPRC | 0.798 / 0.085 | 0.835 / 0.111 |
| Policy threshold (80% hourly sensitivity, calibration; stored unrounded) | 0.0113 | 0.0166 |
| Instability margin (q95 hourly risk change) | 0.0119 | 0.0193 |
| Fit + CV + calibrate time / peak memory | 185 s / 3.0 GB | 200 s / 2.0 GB |

These are development numbers, not performance claims. Post-calibration metrics on the calibration split are in-sample.

## Next actions (operator)

1. Historical Omega prerequisite, resolved in Equilibrium. At that checkpoint, frozen test evaluation: the runner `vitalx.evidence.evaluate` is built, tested and dry-run on calibration (EVALUATION_PROTOCOL.md 1.8). It is blocked on Jeevan's `vitalx.evidence.utility` (utility score and bootstrap). Once that is merged and reviewed, run the test split once per model, as in section 2, and report everything.
2. Review the instability margin. At 0.019 it marks most assessments `verification_recommended` under the 36-fault panel. Any change must use development data only and happen before test is opened.
3. Fault-panel magnitudes need a clinical or engineering source per fault (currently engineering choices, labelled as such).
4. GUARD plausible ranges with cited sources (implausible, abrupt-change and drift detectors are off until then).
5. Kavana's `RiskStatus` replaces the headline block in the Monitor "Assessment at hour N" panel; her future `IntegrityTimeline` integration must preserve channel/hour selection and linked Guard inspection. Both slots are marked in code and use the existing `types.ts` contracts.
6. Consider enabling branch protection on `main` (operator decision).
7. Safari/WebKit smoke test of the redesign (not yet done).

## Real-data smoke test (engineering check, not a result)

`python -m vitalx.core.train --model hgb --train-fraction 0.1`, run on 2026-12-03 (config `ad5868a2a4ba6a3c`):

- 2,877 train-partition patients (deterministic seeded subset), 111,354 rows
- patient-grouped 3-fold CV inside train: fold AUROC 0.721 / 0.748 / 0.759; AUPRC 0.054 / 0.058 / 0.056; uncalibrated
- 79 s, 0.8 GB peak RSS

This shows the pipeline runs end to end on real data. **It is not a performance estimate:** subset, internal CV, no calibration, no test split.

## Known limitations

- No test-set results exist yet; nothing about clinical performance can be claimed.
- The demo serves calibration-partition patients. The model's alert threshold was chosen on the same partition, so demo behaviour around the threshold is optimistic.
- Hospital A never records EtCO2. 370 sepsis patients are label-positive from hour 1, so early prediction is impossible for them. Report results with and without them.
- No authentication: localhost use only. The dev server sends no CSP; `vite preview` does.

## Team package policy (standing, for any engineer or agent)

**Continuous synchronization.** After every verified checkpoint: review architecture and interface changes; update each affected member's `docs/collaboration/<NAME>/` (starters, TASK, destinations, acceptance criteria, verification commands); rebuild only the affected ZIPs in `~/Desktop/VITAL-X-TEAM-DISTRIBUTION/`; stamp each README and phase document with the package revision and source commit; say which packages need redistribution through the team Google Drive (the operator uploads; never access Google credentials or upload yourself). Keep finished phases as they were; never tell a member to commit a future phase before the organizers open it.

**Every phase folder contains:** `START-HERE.md`, `TASK.md`, `FILE-MANIFEST.md` (local file, work, exact destination, new or modified, dependencies, acceptance, verify command, commit message), `TESTING.md`, `COMMIT-INSTRUCTIONS.md` (the 11 steps, browser and GitHub Desktop) and non-empty starters. Docs are generated from one table so paths cannot drift; regenerate rather than hand-edit them.

**Before release:** cross-check every destination against the repository (and flag any file that already exists as an ownership conflict); place the starters in a clean worktree and run the build and tests, recording the *measured* starter result (expected failures included); extract each ZIP to a temp folder and check for the expected files, empty files, `.git`, `.env`, datasets, models, binaries, patient IDs and secrets; write `docs/collaboration/DISTRIBUTION-REPORT.md`. Never tell anyone to upload the whole repository, a ZIP or the distribution folder.

Current distribution uses **Kavana r5** (source `579c6af`) and **Jeevan and Namratha r4**. Redistribute the Kavana archive. The [distribution report](docs/collaboration/DISTRIBUTION-REPORT.md) records ZIP hashes and measured starter checks.

Omega adds [Phase 2/3 companion archives and contributor status](docs/collaboration/OMEGA-STATUS.md).
