# Research methodology

The confirmatory analysis follows the [frozen protocol](docs/EVALUATION_PROTOCOL.md). Its utility and bootstrap implementation must be verified before test access. Jeevan owns that module. The run-once output lock protects file creation after computation. Two concurrent invocations could both start reading. The sampling rule also needs a prospective disposition for a patient whose first label is positive and who has no preceding observed hour. The test gate remains closed.

## Calibration engineering comparison

Use the previously prepared 24 calibration stays, six per hospital and sepsis-status stratum. The selection rules are in scripts/prepare_round1.py. This deliberately enriched sample informed calibration. Check the frozen manifest and each calibration assignment before reading its raw file. Assess the last recorded hour of every stay. The 24 matched endpoints measure late assessment. They cannot establish early detection.

Score logistic and HGB using their frozen policies. Apply each of the six fault templates independently to each of six channels on a copy. Batch inference over the 36 final feature rows. The corrupted arm weights each scenario equally within each stay. The selective arm retains corrupted decisions only for stays passing the original full-panel policy. Count coverage separately. For descriptive risk versus coverage, order stays by panel width, retain whole tied groups and count errors among retained scenario decisions. Keep the frozen policy fixed.

A newly wrong decision was correct on recorded values and wrong after corruption relative to the same hourly label. Report its count and the number associated with verification. Report whole-stay percentile bootstrap uncertainty with seed 42 and 1,000 draws. Full trajectory summaries use inferred onset at first positive label plus six hours. First-hour-positive stays have left-censored timing. Count false alerts per 24 recorded hours among never-positive stays.

The public source defines shifted hourly labels and the challenge utility. Our reserved partition is part of the public data. The challenge leaderboard used separate hidden data. [PhysioNet/CinC 2019](https://physionet.org/content/challenge-2019/1.0.0/)
