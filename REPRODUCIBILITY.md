# Reproduce the demonstration and engineering study

On the prepared Intel Mac use two terminals from the repository root. First check listeners with `lsof -nP -iTCP:8000 -iTCP:4173 -sTCP:LISTEN`. Reuse an existing healthy instance.

```sh
cd backend
VITALX_ACTIVE_MODEL=hgb-fa94417d2666aacf VITALX_DATA_DIR=../artifacts/round1 OMP_NUM_THREADS=1 PYTHONPATH=src .venv/bin/python -m uvicorn vitalx.api.app:app --app-dir src --host 127.0.0.1 --port 8000 --no-access-log
```

```sh
cd frontend
npm run build && npm run preview
```

Check `curl -fsS http://127.0.0.1:4173/api/core/model` and open `http://127.0.0.1:4173/`. If the proxy fails, check `http://127.0.0.1:8000/api/health` directly. An unavailable model requires the original checksum-verified local artifact. The offline presentation needs only its packaged images. [Preparation and recovery](ROUND-1-DEMO.md)

## Repeat the calibration comparison

Use the frozen Python 3.12 environment, both private model directories, original raw calibration files, and the prepared Round 1 manifest. From the root:

```sh
OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 PYTHONPATH=backend/src backend/.venv/bin/python scripts/calibration_comparison.py > /tmp/vitalx-calibration-comparison.json
```

The script checks the master manifest fingerprint, uniqueness and partition counts, each selected record’s calibration membership and raw checksum, and both frozen model hashes before scoring. Only the 24 selected raw files are read. The combined processed cohort contains all partitions and must be avoided for a pre-test dry run. Per-stay local checkpoints use atomic files under the ignored artifacts/omega-calibration directory. A rerun after interruption reuses finished stays. These files contain private trajectories and must stay on the host. The public JSON contains aggregate values only. Checkpointed timings refer to the original compute session.

Protocol checkpoint `33187d20e1ad8b7b8d75a5485961cd3aae9ce7b5`. Frozen confirmatory protocol SHA-256 `38e745b190b87bee586fd00d5f91ca32362c01db9366d9f2a5a9ccbcee00b0cf`. Dataset acquisition manifest SHA-256 `d466c1b25e16c51770484087ec121612b0a8922b5c461d4450df1df2e9ca60f7`. The result JSON records model fingerprints. Fresh performance measurements depend on host load. Reproduce fixture checks with the backend and frontend commands in README. Never point pre-test verification at the combined patient archive.

## Final evaluation prerequisites

Have the contribution owner deliver the official utility and bootstrap interface, compare outputs with the challenge reference and verify numerical edge cases. Establish an exclusive pre-read reservation and a recovery policy for interrupted evaluations. Resolve the positive-from-first-hour sampling rule prospectively. Confirm model fingerprints, split identity, scoring equivalence, memory and runtime on development data. Only then review the frozen one-run authorization. No official utility score is reported.
