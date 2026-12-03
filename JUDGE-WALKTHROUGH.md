# Judge walkthrough

## Three-minute LIVEWIRE investigation

1. **0:00–1:00** Open the local Data Studio on port 4174. Drag one calibration PSV from the private judge kit into **Import**. Inspect its verified hours and missing cells, choose **Run frozen model**, and compare the displayed prediction with the kit’s results table.
2. **1:00–2:00** Open **Monitor**, select a channel and move the replay hour. Open **Guard** to inspect its flags, then **Lab → Risk universe**. Select and pin a fault, or move through time to see how its sensitivity changes.
3. **2:00–3:00** Open **Data Studio → Editor**. Enter HR 82 at hour 1, add an hour and enter HR 95. Leave unknown cells blank. Validate, score and open Overview. For the signature comparison, importing the supplied synthetic deterioration CSV returns 3.707% at hour 48.

The hosted walkthrough uses built-in synthetic cases. Use the prepared local machine for historical files. [LIVEWIRE operator guide](docs/LIVEWIRE.md)


## Three minutes

Open Overview and choose **Judge experience**. Use the right arrow or **Next stage** to advance. Stages 1–3 introduce the question, follow the frozen model pipeline and explore the interactive patient atlas. Spend 30 seconds on stages 4–5 to show a real calibration replay and a flag. At stage 6 choose **Apply temperature under-read**. At stage 7 pin the temperature and heart-rate under-reads from the 36 returned predictions. At stage 8 report 37 crossings among 864 scenarios and the workload of 23 requests for 24 stays. Finish at stage 9 with the independent results and the all-negative fault-panel limitation. [Exact controls and recovery](ROUND-1-DEMO.md)

## Seven minutes

| Time | Operator action | Point to make |
|---|---|---|
| 0:00–0:45 | Open Overview and start the presentation. | Ask whether one unreliable observation can change the decision. |
| 0:45–1:35 | Stages 2–3. Inspect the boosted-tree and calibration stages, then rotate the patient atlas and select temperature. | Distinguish the model’s inputs from the atlas illustration. The channel labels show the recorded hour and missingness. |
| 1:35–2:35 | Stages 4–5. Scrub a calibration stay, then inspect a flagged hour. | An observed pattern alone cannot establish a broken sensor. |
| 2:35–3:35 | Stage 6. Run the temperature under-read. | Read the two live estimates and compare them with the operating threshold. |
| 3:35–4:50 | Stage 7. Rotate the landscape. Pin temperature and heart-rate under-reads, switch to the matrix and change the hour. | Every point corresponds to a scored scenario. Each new hour has its own result. |
| 4:50–6:15 | Stage 8. Inspect normalized utility and its provenance inside the walkthrough. In the extended workspace, choose Risk versus coverage and inspect the heatmap. | Show the 23 review requests and the nonmonotonic error curve. |
| 6:15–7:00 | Open Evidence and compare HGB and logistic utility. | On 200 held-out panels, 172 requested review. All assessment hours were label-negative. |

If live inference fails, use the **recorded offline presentation**. Say that the displayed figures were captured earlier. The deck and research report work without the server.
