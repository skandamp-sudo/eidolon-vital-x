# Measured resource use

Single-worker CPU inference on Intel macOS 26.7.3. OMP, OpenBLAS and MKL were limited to one thread in the reproducibility replay. Wall time includes each worker's experiment and local file reads. Process peak RSS includes interpreter and libraries; observations were held in RAM only. Numbers describe this machine and cache state.

| Experiment | Wall seconds | Peak RSS, decimal MB |
|---|---:|---:|
| Entire 6,050-stay cohort-versus-individual parity audit | 25.40 inside audit (28.75 process) | 788.5 |
| 400-stay verification comparison and 1,000 patient bootstraps | 24.90 | 199.6 |
| 245-hour physical and legacy panel comparison | 20.44 | 198.6 |
| Retrospective synthetic witness search | 4.38 | 190.1 |
| Longitudinal alert policies | 2.53 | 198.8 |
| Assessment calibration | 1.75 | 198.9 |

The original 24-stay replay took 1.75 s and the 600-stay replay took 25.39 s inside the historical routines. On the new assessment, median clean-history inference was 3.49 ms, the 36-scenario batched feature and prediction pass was 39.83 ms, and original GUARD inspection was 0.36 ms. Constructing the collection of review masks from precomputed scores took 0.15 ms for the batch. Individual rule end-to-end latencies and real bedside throughput were not benchmarked.

The selected 33-evaluation synthetic flip search took 154.6 ms in its recorded run. The local HTTP boundary accepts at most two concurrent Studio/research computations. Deadline checks are cooperative between model evaluations. Standard demo, startup and request latency can depend substantially on machine load.

The first panel run returned its aggregate outputs, but the sandbox denied the external time utility's final system clock query. Its exit status could not certify memory usage. The isolated process replay measured peak RSS directly and verified all six numerical JSON files plus the CSV without overwriting them. [Exact measurements and verified filenames](REPLAY-PROFILE.json)
