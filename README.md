# EIDOLON VITAL-X

**Sensor-failure-aware early sepsis risk assessment.** Team EIDOLON, CODE RUSH 2026.

> Research and clinical decision-support prototype. **Not a clinically validated diagnostic system.** Do not use it for patient care.

Research question: can an early sepsis prediction system identify when its predictions become unreliable under plausible measurement failures, and communicate that instability transparently?

Overview connects five workspaces that share one backend and one prediction pipeline:

- **MONITOR**: patient replay and risk over time
- **GUARD**: measurement integrity
- **CORE**: model and calibration
- **LAB**: sensor-fault injection and the Risk Stability Engine
- **EVIDENCE**: reproducible results and limitations

## Status

- **Data genesis (Phase 0B): done.** All 40,336 official records are verified and validated (0 issues), split 70/15/15 by patient with zero overlap. See [docs/DATASET.md](docs/DATASET.md).
- **Development models:** logistic regression and HGB were fitted on training patients and calibrated on a separate partition. The calibrated HGB powers the local demonstration. Held-out evaluation is pending.

For the judge demonstration, use [the three-minute runbook](ROUND-1-DEMO.md). For project history, see [HANDOVER.md](HANDOVER.md).

## Requirements

Intel or Apple Silicon Mac (or Linux) with Python 3.12, [uv](https://docs.astral.sh/uv/), Node 20+ and npm. CPU only; no Docker, no paid services.

## Setup

```bash
cd backend && uv sync
```

```bash
cd frontend && npm install
```

## Get the data (about 40k files, a few minutes)

PhysioNet/CinC Challenge 2019 v1.0.0, open access. See [docs/DATASET.md](docs/DATASET.md) for license and provenance. Data stays local and is gitignored.

```bash
cd backend && PYTHONPATH=src uv run python -m vitalx.data.acquire
```

```bash
cd backend && PYTHONPATH=src uv run python -m vitalx.data.pipeline
```

## Run

```bash
cd backend && VITALX_ACTIVE_MODEL=hgb-fa94417d2666aacf PYTHONPATH=src uv run uvicorn vitalx.api.app:app --app-dir src --host 127.0.0.1 --port 8000
```

```bash
cd frontend && npm run dev
```

Open http://127.0.0.1:5173. The frontend proxies `/api` to the backend.

## Checks

```bash
cd backend && uv run pytest && uv run ruff check src tests && uv run mypy
```

```bash
cd frontend && npm run build && npm run lint
```

## Docs

- [Dataset](docs/DATASET.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Research protocol](docs/RESEARCH_PROTOCOL.md)
- [Acceptance criteria](docs/ACCEPTANCE_CRITERIA.md)
- [Contribution plan](docs/CONTRIBUTION_PLAN.md)
- [Handover](HANDOVER.md)
