# Can a faulty ICU measurement change a sepsis alert?

**Team EIDOLON · IGNITRON 2K26, CODE RUSH · Research prototype**

## Abstract

VITAL-X scores a recorded ICU history and repeats the assessment on copies with controlled sensor faults. In a matched engineering study on 24 selected calibration stays, 37 of 864 simulated decisions crossed the alert threshold. Verification covered all 34 newly wrong decisions, but only one stay retained an automatic decision. These results demonstrate measurement sensitivity and a substantial review burden. A larger calibration comparison found no eligible replacement. On 6,051 independent stays, HGB achieved AUROC 0.832 and normalized utility 0.351. [Equilibrium results](docs/EQUILIBRIUM-RESULTS.md)

## Motivation and related work

A clinician seeing a risk score has little immediate information about whether a single recorded measurement drives the alert. The 2019 PhysioNet/CinC Challenge established an hourly sepsis prediction task with an early-warning utility. VITAL-X uses its public data and adds an engineering question about sensitivity to specified recording errors. It makes no claim to challenge ranking. [Original study](https://doi.org/10.1097/CCM.0000000000004145) · [Public dataset](https://physionet.org/content/challenge-2019/1.0.0/)

## Architecture and methodology

The local FastAPI process scores histories on CPU. Patient-grouped training folds selected histogram gradient boosting over logistic regression. Causal feature processing uses observed history, time since measurement and trailing means. Isotonic calibration and model-specific thresholds came from a separate patient partition. The original alert and each perturbed alert use the same model and policy. The six-workspace frontend shows the returned values and lets the operator inspect the signal, hour and scenario. [Architecture](ARCHITECTURE.md) · [Dataset preparation](docs/DATASET.md) · [Comparison design](RESEARCH-METHODOLOGY.md)

## Results and interpretation

Training-fold HGB AUROC of 0.820 coexisted with AUPRC of 0.095 at about 1.8% positive-hour prevalence. In the deliberately enriched endpoint sample, mean temperature over-read sensitivity was 3.70 percentage points. Review coverage came at the cost of 23 requests for 24 assessments. Error did not decline monotonically as increasingly wide panels were excluded. A reference-equivalence check on one entire panel compared batched scoring with the original single-history scoring. [Full comparisons, timing and denominators](EVALUATION-RESULTS.md)

## Ethics and next evaluation

Keep patient histories and learned model binaries on the research host. The submission includes aggregate evidence and synthetic screenshots. Do not use its operating point for patient care. The gated evaluation is recorded. HGB still flagged 5.465 hours per 24 hours in patients who never developed sepsis. A prospective study would then need to measure false-alert burden, actual verification workload and clinical outcomes. [Limitations](LIMITATIONS.md) · [Reproducibility](REPRODUCIBILITY.md)
