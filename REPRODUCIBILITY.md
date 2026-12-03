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

## Equilibrium evidence

Read the published aggregate to inspect the independent results. The completed study refuses repeat access. Baseline 37f2633, preregistration 81dee91, frozen evaluation code b455341. The SHA-256 of the freeze manifest is 9a3300f380871f897d61bf6c2a7116e9be6c8cb946eff57a9652012477eccfca. Keep the original ledger on the prepared machine.

To reproduce numerical gates without patient data, download the pinned reference to a temporary directory, then run from the repository root.

```sh
curl -fLsS https://raw.githubusercontent.com/physionetchallenges/evaluation-2019/467c49b514542be7a4a0bafe40fa2c3b064dda2e/evaluate_sepsis_score.py -o /tmp/equilibrium-reference.py
PYTHONPATH=backend/src backend/.venv/bin/python scripts/equilibrium_reference.py /tmp/equilibrium-reference.py
(cd backend && .venv/bin/python -m pytest -q tests/test_equilibrium.py)
```

For calibration-only reproduction, run `PYTHONPATH=backend/src OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 backend/.venv/bin/python scripts/equilibrium.py`. The script writes aggregates to stdout. Keep measured timings from different runs separate. The joint runner accepts explicit opt-in, the frozen manifest digest and the official source path. Its recovery option only resumes an interrupted reservation with the same identity. A scientific discrepancy seals the reservation.

[Full report](docs/EQUILIBRIUM-RESULTS.md) · [Release manifest](experiments/equilibrium/freeze.json)
