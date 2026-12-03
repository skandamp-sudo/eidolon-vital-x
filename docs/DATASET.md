# Dataset

## Source and license

| Item | Value |
|---|---|
| Dataset | Early Prediction of Sepsis from Clinical Data: PhysioNet/Computing in Cardiology Challenge 2019 |
| Version | 1.0.0, DOI [10.13026/v64v-d857](https://doi.org/10.13026/v64v-d857) |
| Page | https://physionet.org/content/challenge-2019/1.0.0/ |
| Files used | `training/training_setA/*.psv`, `training/training_setB/*.psv` |
| Downloaded from | PhysioNet's official open-data bucket `s3://physionet-open/challenge-2019/1.0.0/training/` (HTTPS) |
| Acquired | 2026-12-03 09:45 UTC |
| License | The project page states **CC BY 4.0**; the bundled `LICENSE.txt` states **ODbL**. Both permit research use with attribution. Cite Reyna et al., *Crit Care Med* 2020, and the PhysioNet DOI. |

PhysioNet now publishes this dataset only as individual files. The former `training_setA.zip` and `training_setB.zip` links are gone (one times out, the other returns 404), and no project ZIP is offered. Integrity is therefore checked per file: each file's MD5 must match the official bucket listing before it is kept, and its SHA-256 is recorded in `data/raw/MANIFEST.csv`. The manifest's own SHA-256 is `d466c1b2…60f7`. Downloads only accept keys matching `training_set[AB]/p\d{6}.psv`, so no file can be written outside `data/raw/`.

**Raw and processed data are gitignored and must never be committed.**

## Reproduce

```bash
cd backend && PYTHONPATH=src uv run python -m vitalx.data.acquire
```

```bash
cd backend && PYTHONPATH=src uv run python -m vitalx.data.pipeline
```

The first command downloads and verifies the files, resumes safely, and caches the listing. The second builds `data/processed/`.

## Label semantics (verified on the official page)

For sepsis patients, `SepsisLabel = 1` when t ≥ t_sepsis − 6 h, and 0 before that. For non-sepsis patients it is always 0. The 6-hour early-warning shift is **already applied**; we use the label as published and never shift it again.

## Measured statistics

All values below were measured by `vitalx.data.pipeline` on 2026-12-03. Published counts are shown for comparison only.

| | Total | Hospital A | Hospital B |
|---|---|---|---|
| Patients (published) | 40,336 | 20,336 | 20,000 |
| **Patients (measured, all usable)** | **40,336** | **20,336** | **20,000** |
| Hourly rows | 1,552,210 | 790,215 | 761,995 |
| Sepsis-positive patients | 2,932 (7.27%) | 1,790 (8.80%) | 1,142 (5.71%) |
| Positive hourly labels | 27,916 (1.80%) | 17,136 (2.17%) | 10,780 (1.41%) |
| Sepsis patients positive from hour 1 | 370 | 153 | 217 |
| Stay length, median (p5–p95) | 38 h (14–58) | 39 h (15–58) | 38 h (14–58) |
| Stay length, p99 / mean | 133 h / 38.5 h | 132 h / 38.9 h | 134 h / 38.1 h |

**Stay length** (hours of records per patient):

| Hours | 0–12 | 12–24 | 24–48 | 48–72 | 72–96 | 96–168 | 168–336 | ≥336 |
|---|---|---|---|---|---|---|---|---|
| Patients | 1,019 | 8,656 | 21,123 | 8,490 | 335 | 465 | 238 | 10 |

**Validation.** 0 errors and 0 warnings across all 40,336 files:

- every header matches the 41 expected columns
- no malformed rows or non-numeric cells
- `ICULOS` is strictly increasing with no gaps
- labels are always 0 or 1 and never revert from 1 to 0

**Missingness** (share of hourly rows not measured, all patients):

| Group | Missing |
|---|---|
| HR | 9.9% |
| MAP | 12.5% |
| O2Sat | 13.1% |
| SBP | 14.6% |
| Resp | 15.4% |
| DBP | 31.3% |
| Unit1 / Unit2 | 39.4% |
| Temp | 66.2% |
| Glucose | 82.9% |
| Other 24 labs | 90.7–99.8% (Bilirubin_direct highest) |
| EtCO2 | 96.3% |
| Age, Gender, HospAdmTime, ICULOS | 0% |

**Site differences that matter:**

- **EtCO2 is never recorded in hospital A** (100% missing; 92.4% in B).
- Unit1/Unit2 are missing for 48.9% of rows in A versus 29.6% in B.
- HR is missing for 7.7% of rows in A versus 12.1% in B.

Full per-feature quantiles, per hospital, are in `data/processed/dataset_summary.json` and `GET /api/dataset/summary`.

## Partitions

Patient-level split with seed 42, stratified by hospital × patient sepsis status, using `vitalx.data.split`:

| Split | Patients | A | B | Sepsis patients |
|---|---|---|---|---|
| train (70%) | 28,235 | 14,235 | 14,000 | 2,052 |
| calibration (15%) | 6,050 | 3,050 | 3,000 | 440 |
| test (15%) | 6,051 | 3,051 | 3,000 | 440 |

- **Patient overlap between splits: 0**, verified on every build by `verify_disjoint`.
- `split_manifest.csv` SHA-256: `f87315d69cb492612aecbee817efc225b8aeb1bfed57c464ff66af6e8f3a4017`
- The manifest is reproduced byte-for-byte by a second independent build.

## Build resources

Ingestion, statistics and split together take 88 s with a peak resident memory of 1.24 GB (Intel Mac, measured with `/usr/bin/time -l`). Downloading the 40,336 files (255 MB) took about 8 minutes with 96 parallel connections on the connection used here.
