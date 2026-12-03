# Round 1 · three minutes at the console

Open http://127.0.0.1:4173 on the demonstration Mac. The expected header reads **API connected** and **Model ready**. Core should identify the calibrated model as `hgb-fa94417d2666aacf`. All probabilities below were measured through this production preview. Historical references and their individual predictions stay on the operator's Mac.

| Time | Operator action | What to tell the judges |
|---|---|---|
| 0:00–0:25 | In Overview select **Steady course** (SYN-001). Monitor opens at hour 48. | The model estimates 0.179% at this hour. GUARD marks missing temperature at hour 2. A missing measurement is a reason to inspect the record. |
| 0:25–0:55 | Open Lab. At hour 48 simulate the default heart-rate **Stuck** fault, starting at hour 43 for six hours. | Baseline and perturbed risks both round to 0.00179. The single-fault verdict is `stable_under_tested_scenarios`. Expanding to all 36 faults gives 0.00083–0.01807 and `verification_recommended`. The choice of faults matters. |
| 0:55–1:30 | In Monitor choose **Change patient → Historical**, first stay in the list. Select hour 2, then hour 68. Open Guard for the integrity timeline. | The estimate rises between those two hours. The trace can fall between observations. Read the two percentages from Monitor. The exact reference, outputs and hour-68 verdict are in the private operator card below. |
| 1:30–2:30 | In Overview select **Gradual deterioration** (SYN-002). Enter Lab at hour 48. Set Temperature, **Miscalibrated**, start hour 43, factor 0.85. Simulate, then **Run all 36 faults**. | The recorded risk is 0.03707. The simulated under-read lowers it to 0.01113, crossing the frozen 0.0166358595194085 alert threshold. The single-fault and full-panel verdicts are both `verification_recommended`. The full range is 0.01113–0.04259. |
| 2:30–3:00 | Open Core, then Evidence → Development results. | HistGradientBoosting uses 82 causal features and isotonic calibration. Recorded patient-grouped training CV means are AUROC 0.820 and AUPRC 0.095, versus 0.790 and 0.081 for logistic regression. These are development results. Held-out performance and clinical benefit remain unknown. |

The private card is `artifacts/round1/operator-card.md`. If it is unavailable, select the first historical entry in the prepared 24-stay list and read the plotted values. The 36 scenarios apply six faults to each of six measurements on separate copies of the observed history. The range measures sensitivity to those engineering choices. Its width, threshold crossing and any unscorable scenarios determine the verdict. The frozen width margin is 0.019253. Calibration stays also informed calibration and policy selection. These selected examples cannot estimate deployment performance.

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

If the preview cannot reach the API, try `curl -fsS http://127.0.0.1:8000/api/health` directly. If health works but the model route fails, check the active ID, Python environment and model checksum against docs/EVALUATION_PROTOCOL.md. If historical stays are absent, check the replay directory and restart with the data-root argument above. Reload the page to refresh workspace data after a restart. The Chrome production preview is the verified browser path.
