# LIVEWIRE · local Data Studio

Open **Data Studio** in the local SYNAPSE console. The hosted edition keeps its existing synthetic allowlist. A standard production build displays a local-only notice when a judge visits the workspace.

## Choose a history

| Source | What to supply | Validation |
|---|---|---|
| Calibration library | Select a study reference. Filter by minimum recorded duration, at least one observed value for a channel, or a detected event on the six monitored channels. | The local service verifies the master split and acquisition-manifest fingerprints, checks calibration membership before reading a record, then verifies the individual source SHA-256. |
| Historical import | One official PhysioNet PSV or an unquoted numeric CSV with the same ordered 41 columns, including the source label. UTF-8, blank or `NaN` for missing data, up to 48 KiB and 96 recorded rows. | The browser fingerprints the entire numeric table, including hour order, missing positions and the source label. The server accepts only a match to its verified library and returns its own copy for preview. Renaming a file cannot grant approval. |
| Synthetic import | Download the blank CSV. Keep its unit-bearing headers, the `Synthetic` column and the value `1` in every row. Enter only invented numeric observations. | Exact header, finite numeric cells, consecutive ICU hours starting at one, explicit missingness, unit/encoding bounds and at least one recorded vital or lab. |
| Synthetic editor | Add an hour, enter observations under Vitals, Laboratory or Context, and inspect a signal. Select a cell and use **Mark cell missing**, or clear it. | The same CSV schema and backend validation apply. Removing an hour renumbers later synthetic rows. The chart reflects the editor values before scoring. |

The operator library contains up to 48 eligible calibration stays per hospital in frozen manifest order. Historical stays retain their original ICU hour numbering. The admission limits bound parsing and replay work. The library is a demonstration selection with no statistical sampling claim. Unit annotations and broad numeric checks catch selected mistakes. Plausible values with incorrectly reported physical units cannot be distinguished automatically.

## Score and explore

Review the validated table, then choose **Run frozen model**. Both synthetic and historical inputs use the original causal-v1 features, HGB artifact, isotonic calibration and threshold. The label is excluded from the feature vector. Preview omits labels, and no names, free-text patient fields or uploaded files are stored. A missing estimate is explicitly unavailable.

**Open Monitor** to rotate the illustrative atlas or change the assessment hour. **Guard** inspects the selected history’s measured signals. **Lab → Fault designer** changes one signal on a copy. **Risk universe** computes the current 36 scenarios, supports pins, and plays the landscape through time. **Overview** reads the same active history. The separately named **Signature experiment** deliberately loads its fixed SYN-002 preset.

![Local synthetic observation editor with measured cells and explicit missing values](design/livewire/synthetic-editor.jpg)

![Calibrated local prediction for the generated deterioration history](design/livewire/synthetic-prediction.jpg)

## Prepared-machine startup

On the operator machine use **http://127.0.0.1:4174/#/studio**. The dedicated API is on **127.0.0.1:8001**. The original demonstration can continue on 4173 and 8000. Check listeners before starting another instance. From the repository root in separate terminals:

```sh
cd backend
VITALX_STUDIO_LOCAL=1 VITALX_STUDIO_SOURCE=../data \
VITALX_DATA_DIR=../artifacts/round1 VITALX_MODELS_DIR=../models \
VITALX_ACTIVE_MODEL=hgb-fa94417d2666aacf OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 \
PYTHONPATH=src .venv/bin/python -m uvicorn vitalx.api.app:app \
  --host 127.0.0.1 --port 8001 --workers 1 --no-proxy-headers \
  --no-access-log --limit-concurrency 32
```

```sh
cd frontend
npm run build:local
VITALX_LOCAL_API_PORT=8001 npm run preview -- --port 4174 --outDir dist-local
```

The portable release includes the pinned original model. Two private directories are optional for users who independently obtain historical data. `VITALX_STUDIO_SOURCE` points to the source data root containing both frozen manifests and raw calibration files. `VITALX_DATA_DIR` points to the smaller calibration-only replay directory. Loading the full mixed cohort through the Studio-enabled replay service is rejected. A missing or mismatched source disables the library. The editor can still operate with the verified model and without a library. [Preparation guide](../README.md#local-installation)

## Privacy and recovery

Local Studio routes are opt-in, loopback-only, size-limited and JSON-only for writes. Two simultaneous expensive operations are admitted per worker. A busy service returns HTTP 429 and the operator can retry. Model, policy and metadata must match all three frozen pins. An imported historical handle resolves to an approved source. Synthetic handles live only in worker memory, are limited to 16 and expire after one hour. Expired entries are removed on lookup or insertion. Reimport after eviction or restart. The browser stores no histories in local storage. Numeric data cannot establish whether someone truthfully declared a history synthetic. Enter invented measurements only.

Railway does not register the local router. The Vercel relay does not forward its paths. The standard hosted build contains no historical file selector. Keep the operator preview on loopback. A judge pass for the public demo grants no local library access.

## Judge kit and acceptance checks

The private Desktop folder **VITAL-X-LIVEWIRE-DEMO** contains three unmodified calibration PSV records, three synthetic CSVs, a blank template, data dictionary, source license and attribution, exact measured results, a three-minute walkthrough and SHA-256 inventory. Patient records and study-specific outputs remain outside Git.

The prepared-machine checks below require Chrome and an existing Playwright Core installation. Set `PLAYWRIGHT_CORE` to the module path if it is outside normal Node resolution. The first check needs the local kit and both local APIs. It writes synthetic screenshots to a temporary folder. The second checks the standard production bundle using a controlled sign-in health response.

```sh
(cd backend && .venv/bin/python -m pytest -q)
(cd frontend && npm run build && npm run build:local && npm run lint && node --test relay.test.mjs)
node scripts/verify_livewire.cjs
node scripts/verify_livewire_hosted.cjs
```
