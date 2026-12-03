<!-- package JEEVAN revision r3, source commit 9b00e843d040521602f05fa5cf7828f9d5da4980 -->
# Jeevan · Official Phase 3 · Experimental validation and reproducibility

**Goal:** prove that someone else can rebuild our data and baseline results exactly, and document how. This is the evidence judges rely on.

## Destinations

| File | Repository path |
|---|---|
| `check_reproducibility.py` (starter) | `experiments/check_reproducibility.py` |
| `REPRODUCIBILITY.md` (template) | `docs/REPRODUCIBILITY.md` |

## What to check (on your own machine, with the real dataset)

1. **Data:** run the acquisition and the pipeline (see the README). Your `split_manifest.csv` SHA-256 must equal the value in `docs/DATASET.md` (`f87315d6…4017`). The patient, row and sepsis counts must match DATASET.md.
2. **Determinism:** run the pipeline twice; the manifest hashes must be identical.
3. **Model determinism:** run the train-partition smoke test twice:

   ```bash
   cd backend && PYTHONPATH=src uv run python -m vitalx.core.train --model hgb --train-fraction 0.1
   ```

   Check that the cross-validation metrics are identical, or explain any difference (thread count, library version).
4. **Environment:** record OS, CPU, RAM, the Python version and the versions of numpy, pandas and scikit-learn (`uv tree --depth 1`).
5. **Never** run or report test-split evaluation yourself. That is done once, by the team lead, on a frozen model.

## Acceptance criteria

- [ ] `check_reproducibility.py` exits 0 only when the manifest hash and dataset counts match `docs/DATASET.md`
- [ ] `REPRODUCIBILITY.md` lists every command, environment detail and hash you observed, including any mismatch
- [ ] No numbers are invented; each is copied from a command you ran
- [ ] The pull request contains only your two files

## Commit

- Branch: `jeevan/phase3-reproducibility`
- Commit message: `docs(evidence): add independent reproducibility check and report`
