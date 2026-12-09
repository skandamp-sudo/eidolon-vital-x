# Future independent validation

Obtain separate study authorization, appropriate data access and a governance decision before processing any external patient observations. No MIMIC-IV or eICU records were obtained here.

1. Register site and time periods, target population, inclusion rules, available measurement devices, channel synchronization and the clinical reference standard. Confirm a defensible mapping from native timestamps and units to the locked feature schema. Mark unavailable mappings and overlapping patients explicitly.
2. Freeze model and preprocessing fingerprints, cutoff, review policies, overload behavior, missingness handling and endpoints. Predefine operator-meaningful margins and maximum notification delay with clinical stakeholders. Independently characterize event rates or use a declared panel with transparent scenario weights.
3. Evaluate patient-disjoint, site-stratified cohorts with no tuning. Include observed reference errors or a second unseen fault family to test incremental capture beyond the design panel. Preserve comparison at fixed workload and report misclassification on retained and reviewed examples separately.
4. Report both directions of harm, calibration slope/intercept, reliability, workload, detection delay, adjudicated value where available, and patient-cluster uncertainty by hospital. Report insufficient strata and missing outcomes explicitly. Model adoption would need a separate prospective human-factors and safety study.
