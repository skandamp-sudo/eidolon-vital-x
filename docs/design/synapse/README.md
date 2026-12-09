# SYNAPSE · investigation guide

Open the [local console](http://127.0.0.1:4173). Select **Temperature** on the Overview core, then **Inspect anatomy →**. Replay time is measured in ICU hours. The illustrated anatomy locates measurement channels. The activity strip shows requests from this browser.

## Follow one investigation

| Workspace | Select or change | What responds | Missing data and recovery |
|---|---|---|---|
| Overview | Select one of six orbits or change the replay hour. | Read the value, last observed hour and integrity flag. Open Monitor or Guard on that channel. A matching Lab experiment adds its original prediction, perturbed prediction and verdict scope. | An unavailable model, loading timeline and absent reading have separate states. **Try again** reloads failed study, model or replay data. |
| Monitor | Pick an anatomical surface, hotspot, chart or channel. Focus or isolate it, change layers, rotate, zoom or enter fullscreen. | The inspector shows the selected measurement and its recent history. Clicking a chart selects the body location and time. Front, rear and side presets affect only the view. | Keyboard controls and an illustrated 2D fallback provide channel access. A missing reading keeps its hour and unit. |
| Replay | Drag time, step an hour, change speed or jump to the next recorded reading, flag or alert crossing. | Traces, risk, anatomy and flag inspectors share one hour. The crossing compares consecutive scored hours against the frozen threshold. | An unavailable jump is disabled. Selecting a different patient stops playback. |
| Guard | Select a measurement, rule, event or heatmap cell. | Inspect the pattern, its rule and up to two preceding hourly rows. **Locate on anatomy** carries the selected hour and measurement into Monitor. | An empty match is explicit. Establishing the cause of a flag requires independent evidence. |
| Lab universe | Select a point by mouse or keyboard, choose a matrix cell, filter a fault family, orbit the camera, zoom or enter fullscreen. | Both views inspect the same returned scenario, paired measurements, prediction and crossing. Playback waits for each hour’s scores. | The matrix works without WebGL. A failed or pending sweep hides results belonging to another hour. Retry repeats the selected hour. |
| Lab comparison | Pin up to three results at one model, patient and hour. | Compare measured and altered observations, last changed value, original and altered risks, percentage-point differences, crossings and individual verdicts. | Pinning requires a returned single-fault verdict. Returning to the same hour restores its pins. Pinning in a new context starts a new comparison. |
| Fault designer | Choose a supported measurement, fault, start and magnitude or duration. Copy or reset the configuration, run it, pin it or replay the reveal. | Read the proposed transformation before execution. The result identifies the configuration that actually ran. **Explore all scenarios** returns to the predefined panel. | The published bounds constrain each input. Changing patient or hour retires pending work. Replaying the reveal uses the returned result. |
| Core | Expand a pipeline stage, choose a model’s training folds or select a dataset partition. | Inspect model metadata, grouped cross-validation and hospital composition. The pipeline explains the documented operations. | Partition exploration uses aggregate counts. Missing metadata is labeled. |
| Evidence | Choose a model, metric and subgroup. Hover or focus an interval. Change the review policy, signal–fault cell, calibration figure or recorded curve point. | Read point estimates, patient-cluster intervals, freeze digest, workload, retained errors and denominators. The calibration table compares recorded and corrupted inputs. | A mismatched joint report is rejected. The sampled all-negative assessment hours cannot establish capture of missed positive alerts. |
| Judge Experience | Advance nine stages, rotate the atlas, scrub time, inspect a flag, apply the signature, pin a fault and inspect a metric. | The walkthrough uses the same live inspectors. **P** pauses and **Esc** returns to the console. Follow the [three- and seven-minute paths](../../submission/JUDGE-WALKTHROUGH.md). | Retry live operations or open the separately labeled recorded presentation. |

## Reproduce the comparison

1. Choose **Signature experiment → Apply temperature under-read → Explore all 36 faults**. The case is synthetic SYN-002, hour 48. Its recorded risk is **3.707%** and the threshold is **1.664%**.
2. Pin **Temperature**, **Heart rate** and **Respiration**, each with **Under-read**. Each multiplies one signal by **0.85** from hour **43**. The returned risks are **1.113%**, **3.388%** and **2.285%**, respectively. Temperature crosses the threshold and its individual verdict recommends verification. The other two individual verdicts are stable under their tested fault.
3. Both hour-48 temperatures are missing. The last change was at hour 45, **38.40 → 32.64 °C**. That earlier reading explains how an absent final measurement can coexist with a changed prediction.
4. Move to hour 42 and back to 48. The pins appear only at their scored hour. In Evidence, choose **All stays**, **HGB** and **Normalized utility**. The independent estimate is **0.3515** with a 95% interval of **0.3039–0.3957**. The 24-stay calibration study still shows the original V1 workload of 23 reviews and one automatically retained stay.

## Visual record

| View | Genesis baseline | SYNAPSE production preview |
|---|---|---|
| Overview | [Signal atlas](../genesis/01-overview-daylight.jpg) | [Selected temperature orbit](01-signal-orbits.jpg) |
| Anatomy | [Body atlas](../genesis/03-full-body.jpg) | [Temperature at hour 45](02-anatomy-inspection.jpg) |
| Integrity | [Heatmap](../genesis/06-guard-heatmap.jpg) | [Hour 48 evidence](03-integrity-evidence.jpg) |
| Predictions | [36-scenario landscape](../genesis/09-fullscreen-universe.jpg) | [Three pinned experiments](04-pinned-scenarios.jpg) |
| Evidence | [Research overview](../genesis/11-evidence-daylight.jpg) | [Utility and provenance](05-metric-provenance.jpg) |

[Play or download the eight-second browser recording](investigation.webm). The clip captures the synthetic investigation and aggregate evidence. Each screenshot is 1440 × 900.

## Browser acceptance

| Workflow | Observed in the production preview |
|---|---|
| A · anatomy and charts | A click on the rendered lung outside its hotspot selected respiration. Keyboard hotspot selection and chart-to-atlas selection also worked. |
| B · time | A pointer drag changed the shared hour. Guard showed the resulting hour and channel. Selecting hour 45 exposed its recorded temperature. |
| C · integrity | Selecting the hour-48 missing event opened the temperature evidence and its recent history. |
| D · custom experiment | The temperature multiplier reproduced the signature. A six-hour stale respiration fault from hour 43 returned 3.707% both times. |
| E · comparison | Three individually scored faults appeared side by side. A family filter reduced the 36 projected points to six. |
| F · context | Six rapid hour changes issued one sweep at the final hour. The cached hour restored its pins. The selected camera angle survived workspace navigation. |
| G · research | Metric selection and provenance exposed the sealed HGB result and freeze digest. A changed report was rejected. The curve-point slider and heatmap selection updated the respective inspectors. |
| H · judge | The nine-stage walkthrough ran the signature and inspected a pinned scenario and held-out utility. Pause retained the pin. Escape returned to the console. |
| I · access | Keyboard selection, reduced motion, a forced 2D atlas and a 36-cell matrix worked. All six workspaces fit a 375-pixel viewport in both themes. |
| J · failure | A Lab 503 hid stale results and recovered on retry. A separate API-wide 503 removed the ready prediction. Retry restored the model, replay and study metrics in place. |

Five fresh Chrome contexts on Intel UHD Graphics 630 gave median timings of **347 ms** to the Overview prediction, **109 ms** from signature click to verdict and **844 ms** from opening the landscape to scenario detail. During a short camera rotation, 45 frame intervals had a median of **16.6 ms** and a 95th percentile of **17.8 ms**. These measurements describe this local machine. Safari, assistive-technology sessions, sustained GPU load and physical projection remain unmeasured.
