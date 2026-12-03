# PRISM Genesis gallery

Open [the local gallery](index.html) in a browser or select a full-resolution screenshot below. Each image was captured at 1440 × 900 from the production preview.

| Screen | Observed interaction |
|---|---|
| [01 · Overview in daylight](01-overview-daylight.jpg) | The selected synthetic stay, returned prediction and internal holdout status appear beside the conceptual core. |
| [02 · Overview in dark mode](02-overview-dark.jpg) | The same live state uses aubergine surfaces and brighter channel inks. |
| [03 · Full-body patient atlas](03-full-body.jpg) | The anterior view shows the translucent shell, paired lungs, heart, vessels and skeletal landmarks together. |
| [04 · Inspecting temperature](04-selected-temperature.jpg) | The temperature pin selects the channel. Hour 48 has no reading. The last recorded value was 38.4 °C at hour 45. |
| [05 · Monitor during replay](05-monitor-replay.jpg) | The Pause control shows playback is active. The time cursor, heart-rate trace and six recorded channels advance together. |
| [06 · Guard integrity timeline](06-guard-heatmap.jpg) | The operator selected the missing temperature at hour 48. The selected cell and paired signal history share one time cursor. |
| [07 · Before the perturbation](07-signature-before.jpg) | Only hour 45 has a temperature observation in this six-hour window. The original risk comes from the hour-48 prediction. |
| [08 · After the perturbation](08-signature-after.jpg) | The controlled under-read changes 38.40 °C to 32.64 °C. The returned risk crosses the experimental threshold and requests verification. |
| [09 · Full-screen risk universe](09-fullscreen-universe.jpg) | Each of the 36 columns represents one scored fault. The dashed plane marks the threshold and the diamond marks the original prediction. |
| [10 · Risk universe one hour earlier](10-universe-hour-47.jpg) | The hour-47 panel uses a fresh response and the signal camera preset. Heart-rate under-read gives 3.105% risk. |
| [11 · Independent evaluation](11-evidence-daylight.jpg) | The Evidence workspace compares both frozen models and shows review burden and the sampling limitation. |
| [12 · Full-screen Judge experience](12-judge-fullscreen.jpg) | The opening scene pairs the research question and frozen operating threshold with the conceptual core. |

## Anatomy provenance and use

The torso and limb profiles began in the project’s existing atlas. Genesis adds locally generated contours for the lungs, heart, major vessels, airway, brain, jaw, pelvis, spine, ribs and long bones. The renderer builds triangles from these profiles, shades the interior structures and composites a translucent external shell. The front-view SVG provides a keyboard-operable fallback. The anatomy is identical across patients. Only the labels and traces encode replay measurements.

All geometry, shaders and fallback paths are first-party project source. No third-party anatomical asset or external asset license is involved. The repository provides no separate open-content license for the artwork.

## Evidence provenance

The release audit matched all 58 registered digests against the freeze checkpoint and local artifacts, including the two model binaries and protocols. The read-only ledger recorded the freeze identity and a completed run with 6,051 patient checkpoints. Both published model aggregates matched the live Evidence API and their operating thresholds. The check used ledger metadata, hashes and aggregates. It did not access any held-out observation rows. The UI rejects a mismatch in either model report, artifact identity, threshold or evaluation protocol.

The [scientific report](../../EQUILIBRIUM-RESULTS.md) documents the internal holdout, uncertainty and the 172 review requests in 200 fault panels. All fault-panel hours were label-negative. Clinical benefit and review workload in practice remain unmeasured.
