# Reproducing VERITAS

## Public console and tests

Clone the repository, check out research/veritas, install Node 24 with npm and uv, then run the checked-in setup and start scripts. On macOS/Linux use `sh setup.sh` and `sh start.sh`. On Windows run `setup.bat` and `start.bat`. Open [the local console](http://127.0.0.1:4173/) after readiness. No clinical dataset is required for the UI, synthetic experiments or public regression suite. The three release files live in release-models/hgb-fa94417d2666aacf. Setup verifies their independent size and hash manifest. Use only trusted release bytes.

From backend, run `uv run --no-sync pytest -q`, `uv run --no-sync mypy src` and `uv run --no-sync ruff check src tests`. From the root run `npm --prefix frontend run build:local`, `npm --prefix frontend run lint` and `node --test frontend/relay.test.mjs`. With the console running, `python3 scripts/portable_smoke.py` exercises the synthetic model. Optional local Chrome acceptance uses `node scripts/veritas_browser.cjs`. Set VERITAS_PLAYWRIGHT to an installed playwright-core module if needed. It captures generated-case and aggregate screenshots.

## Restricted research reproduction

To reproduce the selected synthetic case without any clinical files, use the local Lab instructions in the project README. Alternatively, run `PYTHONPATH=backend/src:scripts OMP_NUM_THREADS=1 backend/.venv/bin/python scripts/veritas_example.py` in a disposable checkout. It verifies a private copy of the three publicly distributed model files.

Raw observations and per-patient outputs are excluded. Authorized researchers need a private copy of the specific PhysioNet source files and both original model packages for the historical regression; the public portable release contains only the HGB. The offline loader also requires the exact original split, raw checksums and the 24-stay historical selection manifest. The complete approved calibration-inventory hashes are recorded in ARTIFACT-INTEGRITY.json. The 24-stay manifest, legacy logistic weights and private source directory are genuine prerequisites. A fresh anonymous clone alone cannot rerun the full historical comparison. Use the official [PhysioNet distribution](https://physionet.org/content/challenge-2019/1.0.0/) subject to its terms. The VERITAS scripts select and hash only calibration observation files and do not open the mixed cohort archive.

Execute in a disposable research checkout to protect the recorded outputs. Use Python 3.12 and the locked environment. On Unix, from the repository root:

```sh
export PYTHONPATH=backend/src:scripts
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1
backend/.venv/bin/python scripts/veritas_audit.py
backend/.venv/bin/python -c 'import calibration_comparison as c; print(c.run())'
backend/.venv/bin/python scripts/equilibrium.py
backend/.venv/bin/python scripts/band_baseline.py
backend/.venv/bin/python scripts/veritas_physical.py
backend/.venv/bin/python scripts/veritas_example.py
backend/.venv/bin/python scripts/veritas_alerts.py
backend/.venv/bin/python scripts/veritas_calibration.py
backend/.venv/bin/python scripts/veritas_replay.py
python3 scripts/veritas_figures.py
```

The last command requires an optional local gnuplot binary. The application ships the generated figures and has no plotting dependency at runtime. Seed and data selection are defined in the committed protocol. Compare numerical outcomes independently of timings. The integrity helper recomputes the full sorted path-to-SHA-256 map before recording each boundary. Public CI checks the public subset and aggregate reconciliation. Protected private inventory hashes are checked on the authorized research machine.

The frozen feature extractor calls the six-row trailing mean a six-hour feature. In histories with gaps, six rows may span more than six clock hours. New intervention windows and experimental trends explicitly use ICULOS. The old feature definition remains part of model identity. Source records and original scientific artifacts are never edited by the experiments.
