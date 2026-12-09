# VERITAS research report

**The frozen fault engine did not beat a threshold band on the preregistered primary endpoint.** At equal workload both flagged 295/295 newly induced errors. The engine did retain a lower fraction of wrong fault decisions. The evidence supports measurement-specific investigation and a secondary retained-error finding that needs independent replication.

| Assessment result | Frozen V1 | Matched threshold band | Crossing only |
|---|---:|---:|---:|
| Reviews / 245 hours | 194 | 194 | 130 |
| Automatic coverage | 20.82% | 20.82% | 46.94% |
| Induced false alerts flagged / 260 | 260 | 260 | 260 |
| Induced missed alerts flagged / 35 | 35 | 35 | 35 |
| Retained wrong / scorable | 396 / 1,836 | 900 / 1,836 | 1,620 / 4,140 |
| Retained error | 21.57% | 49.02% | 39.13% |

V1 minus matched band capture was 0.00 percentage points (paired 95% interval 0.00 to 0.00). Retained error differed by −27.45 points (−40.64 to −12.73). Both intervals condition on the observed queues, sampled patients and artificial panel. Median legacy panel inference was 39.83 ms per assessment versus 3.49 ms for the clean history. The development-fitted strict band requested 203 reviews when transported to assessment. The exact workload match is a retrospective queue.

| Direction | Decisions | Newly harmed | Previously wrong, corrected | Unchanged correct | Unchanged wrong |
|---|---:|---:|---:|---:|---:|
| Label-negative hours | 7,020 | 260 | 62 | 4,492 | 2,206 |
| Label-positive hours | 1,800 | 35 | 26 | 1,477 | 262 |

200 development stays and 200 disjoint assessment stays were drawn from the original calibration partition. The primary assessment used 195 negative and 50 positive hours. Five septic assessment stays had no eligible negative hour. This is an enriched pilot. The original calibrator and threshold had already seen calibration labels.

A separate panel of 34 physical-unit interventions induced 182 false alerts and 21 missed alerts across 8,330 decisions. In a selected synthetic case, changing two temperature readings by −0.1 °C moved a real model score from 1.8071% to 1.3189% with no new GUARD finding. The selection examined 889 candidate interventions. The experiment cannot establish the prevalence of such errors in devices.

Among 8,810 longitudinal assessment hours the calibrated HGB had Brier 0.05044, calibration slope 0.605 and 10-bin ECE 0.02556. Two-consecutive-hour confirmation reduced notifications from 10.62 to 9.76 per recorded patient-day, lost one of 42 previously detected eligible stays and delayed the median paired detection by one hour. A one-notification budget suppressed 385 otherwise positive-label alerts. No new policy is recommended for clinical use.

The archived independent HGB results remain AUROC 0.83219, average precision 0.10541 and normalized challenge utility 0.35149. Its fault subsample had **zero positive assessment hours**. These figures were read from sealed aggregates. The original 24-stay and 600-stay calibration experiments were freshly reproduced. [Scientific verdict](SCIENTIFIC-VERDICT.md) · [Reproduce](REPRODUCIBILITY.md) · [Full policy comparison](BASELINE-COMPARISON.csv) · [Sealed record](../../experiments/equilibrium/heldout.json)
