# Judge questions

**Why does the baseline score change when the sensor reading changes?** The altered history produces different causal features. The same tree ensemble and calibrator then return a new estimate. The experiment holds the synthetic stay fixed.

**Did review prevent 34 errors?** We observed 34 scenario decisions change from correct to incorrect. All occurred in panels marked for review. We measured neither reviewer decisions nor clinical outcomes.

**Why does the challenge benchmark matter here?** It defines the labels and reward for timely detection. Normalized utility on the internal held-out partition was 0.351 for HGB and 0.214 for logistic regression. These scores use the reference-verified challenge formula.

**How much can the policy automate?** Only one of the 24 selected endpoints passed the full policy. That endpoint was negative. Automatic-case sensitivity is undefined.

**Where are the patient confidence intervals?** The two displayed intervals resample whole stays. The Evidence workspace also shows 1,000-draw patient-cluster intervals for both frozen models.

**Can judges run this without the dataset?** They can use the offline deck and inspect the public code. The live demo needs the local calibrated artifact; historical replay also needs the private prepared calibration sample.
