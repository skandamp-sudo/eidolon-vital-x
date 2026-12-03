# Acceptance criteria

A phase is accepted only when every item below is verified by a command or test, not asserted.

## Every phase

- [ ] `cd backend && uv run pytest` passes
- [ ] `uv run ruff check src tests` and `uv run mypy` are clean
- [ ] `cd frontend && npm run build && npm run lint` pass
- [ ] Staged files contain no secrets, raw `.psv` data, `data/raw`, `data/processed`, model binaries, `.venv` or `node_modules`
- [ ] Docs match the implementation; no reported number lacks a source command

## Phase 0B: data genesis

- [ ] Every official training file downloaded and MD5-verified; `PROVENANCE.json` records the source, version, license and date
- [ ] Measured patient counts reported next to the published counts (A 20,336, B 20,000)
- [ ] Every malformed record appears in `ingestion_issues.csv`; nothing is silently dropped
- [ ] Missing values preserved as NaN
- [ ] Split is 70/15/15, seed 42, patient-level, stratified, with zero overlap verified
- [ ] Split manifest SHA-256 is identical across two builds
- [ ] `/api/dataset/status` and `/api/dataset/summary` work with and without data; no per-patient output
- [ ] Tests cover schema, invalid records, deterministic split, overlap, label exclusion, API, and the dataset-unavailable case

## Phase 1+: modelling (preview)

- [ ] Preprocessing fitted on train only; calibration fitted on calibration only; test used once
- [ ] Results reproducible from a single command and seed
- [ ] Stability engine output never presented as a confidence interval or a safety signal
