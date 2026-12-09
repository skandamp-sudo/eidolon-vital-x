# VITAL-X interface verification

The December 2026 interface release uses the calibrated model `hgb-fa94417d2666aacf`. The pre-release recovery reference is `834bfc9a28a03bdf2061ff1cd1e802eddfabb423`. All live historical views used the prepared calibration sample. Held-out evaluation remains pending.

## From replay to experiment

The previous Overview led with readiness panels. Operators had to find the fault controls and set up the signature case by hand. Monitor showed the six traces in a list. Comparing the sweep with an individual fault required moving between results. The new Overview places the current patient, the signal atlas and the two demonstration actions together.

| Checkpoint | Commit | What was exercised |
|---|---|---|
| T1 · Overview | `2b4e9aa` | Select a channel and hour in the six-channel signal atlas. Each line has its own scale. Missing observations interrupt the trace. |
| T2 · Lab | `6733f6f` | Select one of 36 measured points, match it to its matrix cell, rotate the projection, change the hour and repeat the signature experiment. |
| T3 · Monitor and Guard | `0d6ce7d` | Select a vital on the illustrative anatomical model or flat atlas, compare hours, and select a flagged measurement in the heatmap. |
| T4 · Core and Evidence | `6d072c4` | Inspect each processing step, review the train-fold model comparison, and distinguish recorded results from figures awaiting evaluation. |
| T5 · Judge Experience | `579c6af` | Progress through nine stages, replay a calibration stay, run the signature experiment, inspect the landscape, enter fullscreen and recover from an API error. |
| T6 · Release verification | This record | Exercise the production assets under CSP, inspect screenshots, check resource use and verify the demonstration on the operator's existing preview. |

## What the plots encode

The fixed anatomical mesh illustrates channel locations. Its shape has no patient-specific meaning. Selecting a channel shows its recorded value or missingness at the cursor hour. Guard links that observation to the integrity rule and permits comparison with a second signal on its own scale.

The Lab uses a native SVG orthographic projection. Its horizontal dimensions are categorical. Six measurements and six fault variants determine the 36 positions. Each point's height comes from one returned prediction. The threshold plane, baseline marker and empirical range use the same probability scale. The synchronized matrix and selectors give keyboard access to the numerical results. A near-threshold comparison that the API's returned precision cannot resolve is labelled accordingly.

Changing the hour requests a scenario panel after a 230 ms scrub delay. Playback waits for the current panel to finish. The view retains up to eight hourly reports for the mounted patient and model. Leaving the view cancels client requests. An already-dispatched synchronous backend sweep may finish on the server. A sweep range describes the chosen perturbations and carries no statistical confidence level.

The production preview reproduced the **SYN-002, hour 48** experiment. Multiplying temperature by **0.85** from hour **43** changed **3.707%** to **1.113%** across the **1.664%** threshold. The panel spanned **1.113%–4.259%** and returned `verification_recommended`. Both the faults and the alert threshold are experimental. [Operator sequence](../submission/ROUND-1-DEMO.md)

## Browser and engineering checks

| Check | Observed result |
|---|---|
| Backend | 119 tests passed in 41.72 s. The eight warnings covered the test client deprecation, convergence on small logistic fixtures and metrics on a one-class sample. The suite used an isolated data location and test fixtures. Ruff passed. mypy passed across 37 source files. |
| Frontend | TypeScript project build, Vite production build and Oxlint passed. No package or lockfile changes. |
| Workspace rendering | Six routes at 1440, 1280, 768 and 375 CSS px in both themes. All 48 views fit the viewport horizontally. Wide numerical tables have their own scroll containers. No uncaught page errors, console errors or CSP violations in this matrix. |
| Judge presentation | Stages 06 and 07 captured in all eight viewport/theme combinations. At 375 × 812 px the stage content scrolls independently of the header and footer. On the operator’s preview, pressing P twice retained the signature result. Pausing playback at hour 47 retained the respiration selection and dispatched zero Lab requests during the pause. |
| Interaction and recovery | Keyboard navigation, reduced-motion rendering, patient selection, recorded and missing readings, scenario selection, temporal playback, disabled-WebGL fallback, superseded requests and simulated API 503/retry exercised in Chrome. |
| Scientific artifacts | The active model, threshold and predictions come from the original local API. The changeset contains no edits to the backend, model, patient partitions or frozen protocols. |

## Performance on the demo Mac

Headless Chrome 158.0.8127.107 ran on the Intel Core i9-9880H MacBook Pro with 16 GiB RAM. The production-preview navigation measurement used a 1280 × 850 viewport, two warm-up rounds and six measured visits per route. Elapsed time ends after a representative workspace element appears and two animation-frame callbacks have run. Lab includes the live local backend response.

| Overview | Monitor | Guard | Core | Lab | Evidence |
|---:|---:|---:|---:|---:|---:|
| 100 ms | 130 ms | 133 ms | 126 ms | 868 ms | 134 ms |

On the operator's preview at 1440 px, 20 measured orbit-button activations updated the projected geometry. Median time to the second animation-frame callback was **33.3 ms**, ranging from **32.3 to 34.4 ms** after two warm-ups. These timings describe this browser session. They do not measure display frame rate or native touch latency.

Across 24 six-workspace cycles, forced-GC Overview samples at cycles 4, 12 and 24 held at one document, 614 DOM nodes and 199 listeners. JS heap rose from 5.51 to 5.99 to 6.23 MB. Compiled code showed the largest sampled increase. Separately, all ten Monitor WebGL contexts created across ten rotation/navigation cycles were released on unmount. Long-session GPU memory, hardware touch, screen readers and Safari were not tested.

The anatomy renderer caps device pixel ratio at 1.5 and draws on resize or camera input. The Lab projects on demand. Neither visualization needs an external service or a new dependency. The local screenshot gallery is in `artifacts/transcendence/gallery.html`. The public screenshots below use the synthetic demonstration.

[Overview](screenshots/transcendence-overview.png) · [Selected temperature fault](screenshots/transcendence-landscape.png)
