# Research methodology

The confirmatory analysis follows the [frozen protocol](docs/EVALUATION_PROTOCOL.md). Its utility and bootstrap implementation must be verified before test access. Jeevan owns that module. The run-once output lock protects file creation after computation. Two concurrent invocations could both start reading. The sampling rule also needs a prospective disposition for a patient whose first label is positive and who has no preceding observed hour. The test gate remains closed.

## Calibration engineering comparison

Use the previously prepared 24 calibration stays, six per hospital and sepsis-status stratum. The selection rules are in scripts/prepare_round1.py. This deliberately enriched sample informed calibration. Check the frozen manifest and each calibration assignment before reading its raw file. Assess the last recorded hour of every stay. The 24 matched endpoints measure late assessment. They cannot establish early detection.

Score logistic and HGB using their frozen policies. Apply each of the six fault templates independently to each of six channels on a copy. Batch inference over the 36 final feature rows. The corrupted arm weights each scenario equally within each stay. The selective arm retains corrupted decisions only for stays passing the original full-panel policy. Count coverage separately. For descriptive risk versus coverage, order stays by panel width, retain whole tied groups and count errors among retained scenario decisions. Keep the frozen policy fixed.

A newly wrong decision was correct on recorded values and wrong after corruption relative to the same hourly label. Report its count and the number associated with verification. Report whole-stay percentile bootstrap uncertainty with seed 42 and 1,000 draws. Full trajectory summaries use inferred onset at first positive label plus six hours. First-hour-positive stays have left-censored timing. Count false alerts per 24 recorded hours among never-positive stays.

The public source defines shifted hourly labels and the challenge utility. Our reserved partition is part of the public data. The challenge leaderboard used separate hidden data. [PhysioNet/CinC 2019](https://physionet.org/content/challenge-2019/1.0.0/)

## Pre-test audit record

The original acquisition log contains official object digests. Its SHA-256 and the partition manifest matched the frozen record. Counting unique patient IDs gave exactly 28,235 training, 6,050 calibration and 6,051 reserved patients. Every one of the 24 replay inputs was independently matched to its source checksum and calibration assignment before analysis. The two model binaries matched the protocol fingerprints. The HGB threshold and instability margin were 0.0166358595194085 and 0.019253.

Source inspection found patient-bound forward fill, retrospective trailing windows and a predictor list that excludes the outcome, patient identifier and hospital. Pipelines fit preprocessing inside each training fold. GroupKFold keeps a patient's hours together. Isotonic calibration and policy construction reuse calibration patients. The experimental trend module is separate from model inference. The fixture suite includes causality, split, simulator and missingness checks. The primary artifact records a dirty training CLI at fit time, which limits exact historical reconstruction.

There is a distinction between selection and physical reads. The original training CLI loads the combined cohort before indexing train/calibration patients. Code inspection supports partition-specific fitting, but cannot certify that no held-out bytes were ever loaded in an earlier process. Omega avoided the combined archive. A mocked cohort loader verified that the frozen evaluator rejected the missing utility prerequisite before any read. Presence of callable stubs alone would satisfy its interface probe, so independent reference checks are necessary.

A hand-computed balanced four-row fixture reproduced the expected confusion cells, sensitivity, specificity, precision, F1 and AUROC. All 36 batched predictions in the first development panel agreed with individual model calls. Replaying private checkpoints reproduced the aggregate JSON, including the original timings. Peak resident memory during the resumed aggregate pass was about 183 MiB. Extrapolating the measured 63.1 ms panel time to 200 sampled endpoints gives roughly 13 s for fault scoring alone. Full-cohort bootstrap, cold-start memory and failure recovery for a confirmatory run have no verified budget.
