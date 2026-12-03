# QA track

**Owner:** _team assigns_ · **Owns:** `backend/tests/qa/**`, frontend tests, `docs/qa/**` · **Reads, does not edit:** everyone else's source (file issues instead)

QA verifies behaviour independently. A QA test that fails is a finding to report, not something to "fix" by changing someone else's code.

## Tasks

| # | Task | Done when |
|---|---|---|
| Q1 | Leakage audit tests: no test-split patient in train or calibration; predictors exclude the label; features at hour t are invariant to later rows (once M1 lands) | Tests in `backend/tests/qa/test_leakage.py` pass on the real manifest, skip cleanly without data |
| Q2 | API robustness: invalid methods, oversized bodies, unknown paths, path-traversal attempts, malformed query strings, behaviour when data is missing | Extends `test_api_security.py` coverage in `backend/tests/qa/` |
| Q3 | Reproducibility check: rebuild the pipeline twice and compare the manifest and summary SHA-256 | A script in `backend/tests/qa/` plus the documented result |
| Q4 | Frontend checks: "risk unavailable" is never rendered as low risk; error states show no internals | Vitest tests, once agreed with the UI owner (adding Vitest needs team agreement) |
| Q5 | Release checklist in `docs/qa/RELEASE_CHECKLIST.md`: secret scan, dependency audit (`npm audit`; OSV for Python), and a check that `data/` is untracked | Run before each official phase submission |

## Starter template

Copy this into `backend/tests/qa/test_leakage.py` yourself.

```python
import pytest
from vitalx.data import paths
from vitalx.data.split import read_manifest

@pytest.mark.skipif(not paths.split_manifest_path().exists(), reason="dataset not built")
def test_no_patient_in_two_splits():
    m = read_manifest(paths.split_manifest_path())
    # TODO(Q1): assert each patient has exactly one split and counts match dataset_summary.json
```

## Verify

```bash
cd backend && uv run pytest tests/qa -v
```

```bash
cd frontend && npm audit --omit=dev
```

Record findings as GitHub issues labelled `qa`, with steps to reproduce.
