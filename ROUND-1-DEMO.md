# Round 1 · three minutes at the console

On the demo Mac, open the [local production preview](http://127.0.0.1:4173). Check **API connected**, **Model ready** and the calibrated model ID `hgb-fa94417d2666aacf`. In Overview choose **Judge experience**. Choose **Fullscreen** for projection when the browser offers it.

Advance manually with **Next stage** or **→**. Use **Previous** or **←** to revisit a stage, **P** to pause or resume, and **Exit** or **Esc** to return to the console. When a slider or selector has focus, use its arrow keys to change the value and click **Next stage** to advance. Pause retains the displayed result. If the landscape was playing, choose **Play hours** again when ready. Each stage also offers a link to its workspace.

| Time | Stage | What to show and say |
|---|---|---|
| 0:00–0:15 | 01 · The alert decision | Point to the experimental operating threshold. “Could one unreliable measurement change this decision?” |
| 0:15–0:30 | 02 · Prediction pipeline | Select the tree-ensemble and calibration steps. Each prediction uses 82 causal features and an isotonic calibration mapping. The diagram illustrates the operations. |
| 0:30–0:45 | 03 · Patient partitions | Show how all hours of each stay follow one partition. Training selected the model, calibration supplied the mapping and policy, and the independent evaluation used 6,051 reserved stays. |
| 0:45–1:05 | 04 · Historical replay | The presentation selects the first prepared calibration stay. Read the risk at hour 2, then scrub to hour 68 and compare. Use the private operator card for the exact reference and values. |
| 1:05–1:20 | 05 · Measurement integrity | Return the hour slider to 2. Show the missing systolic pressure flag. **Next flagged hour** advances to another observation worth inspecting. A flag records a measurement pattern. Its cause needs investigation. |
| 1:20–1:50 | 06 · Signature experiment | Choose **Apply temperature under-read**. On SYN-002 at hour 48, a 0.85 temperature multiplier from hour 43 changes the recorded **3.707%** estimate to **1.113%**, crossing the **1.664%** experimental threshold. Both readouts come from the local model. |
| 1:50–2:20 | 07 · Risk Stability Universe | Choose **Next stage**. This opens the full live sweep at the same case and hour. Inspect **Temperature → Under-read**, then rotate the plot or select **2D matrix**. The 36 independent faults span **1.113%–4.259%** and the verdict recommends verification. Scrub back one hour and wait for its own model results. |
| 2:20–2:45 | 08 · Development evidence | Point out the means from patient-grouped training cross-validation. HGB scored AUROC **0.820** and AUPRC **0.095**, compared with **0.790** and **0.081** for logistic regression. |
| 2:45–3:00 | 09 · What remains | Close with the unanswered questions: transfer to another hospital, actual reviewer time and clinical benefit. **Finish** returns to the console. |

## Three reproducible cases for questions

- **Relatively stable under one fault.** Choose **Overview → Steady course** (SYN-001), then **Lab → Fault designer**. At hour 48 choose **Heart rate → Stuck**, start hour 43, duration six hours. Select **Simulate this fault**. Both risks round to 0.179% and the single-fault verdict is `stable_under_tested_scenarios`. Select **Run all 36 faults** for a range of 0.083%–1.807% and `verification_recommended`. Stability depends on which faults were tested.
- **Increasing-risk historical replay.** In Monitor choose **Change patient → Historical**, first stay in the prepared 24-stay list. Compare hour 2 with hour 68 and open Guard. The local card at `artifacts/round1/operator-card.md` contains the exact reference, predictions, single fault and full-sweep verdict. If the card is missing, read the values from the live replay. Keep individual historical results on the operator’s machine.
- **Decision-changing synthetic fault.** Outside Judge mode choose **Overview → Signature experiment → Apply temperature under-read**, then **Explore all 36 faults**. Each point scores one copy of the recorded history at the selected hour. **Play hours** waits for one result before advancing; use **Pause** to inspect a frame. The **2D matrix** displays the same scenarios and probabilities and is the default when WebGL is unavailable.

The empirical range describes sensitivity to these engineering scenarios. It has no confidence level. A threshold crossing, a range at least as wide as the frozen 0.019253 probability margin, or an unscorable fault can trigger verification. The original synthetic stay remains unchanged. Calibration patients also informed model calibration and policy selection, so neither the replay nor these selected examples establish clinical benefit.

## Start or recover on this Mac

From the project root, inspect existing listeners before starting either service.

```sh
lsof -nP -iTCP:8000 -iTCP:4173 -sTCP:LISTEN
curl -fsS http://127.0.0.1:4173/api/core/model
```

For first-time preparation only, create the private calibration replay directory from the local raw files. The preparer checks the frozen split manifest before opening individual calibration stays and rejects an existing destination. Keep generated data local. Reuse the prepared directory on restart.

```sh
(cd backend && PYTHONPATH=src .venv/bin/python ../scripts/prepare_round1.py ../artifacts/round1)
```

In terminal one, from the project root:

```sh
cd backend
VITALX_ACTIVE_MODEL=hgb-fa94417d2666aacf VITALX_DATA_DIR=../artifacts/round1 OMP_NUM_THREADS=1 PYTHONPATH=src .venv/bin/python -m uvicorn vitalx.api.app:app --app-dir src --host 127.0.0.1 --port 8000 --no-access-log
```

In terminal two, from the project root:

```sh
cd frontend
npm run build && npm run preview
```

If the preview cannot reach the API, try `curl -fsS http://127.0.0.1:8000/api/health` directly. If health works but the model route fails, check the active ID, Python environment and model checksum against docs/EVALUATION_PROTOCOL.md. If historical stays are absent, check the replay directory and restart with the data-root argument above. Use **Retry connection** in Judge mode or **Try again** on the failed workspace once the API responds. If the historical sample is unavailable, continue to the synthetic experiment and describe the replay as unavailable. Reload the preview after a restart. Chrome is the verified demonstration browser.
