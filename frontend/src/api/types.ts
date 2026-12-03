// Mirrors backend responses and backend/src/vitalx/contracts.py.
// Change both sides together; see docs/collaboration/INTERFACE_CONTRACTS.md.

export type DatasetStatus = {
  ready: boolean
  artifacts: Record<'raw_provenance' | 'cohort' | 'split_manifest' | 'summary', boolean>
  message: string
  generated_at_utc: string | null
  patients: number | null
}

export type Quantiles = {
  p1: number | null; p5: number | null; p25: number | null; p50: number | null
  p75: number | null; p95: number | null; p99: number | null
  mean: number | null; std: number | null; n: number
}

export type GroupStats = {
  patients: number
  hourly_rows: number
  sepsis_patients: number
  sepsis_patient_fraction: number | null
  positive_label_rows: number
  positive_hourly_prevalence: number | null
  length_of_stay_hours: Quantiles & { histogram: Record<string, number> }
  missingness: Record<string, number | null>
  feature_distributions: Record<string, Quantiles>
}

export type DatasetSummary = {
  generated_at_utc: string
  dataset_version: string
  files_found: { A: number; B: number; total: number }
  published_expected_patients: { A: number; B: number; total: number }
  ingestion: {
    usable_patients: number
    excluded_patients: number
    issue_counts: Record<string, number>
    patients_with_warnings: number
  }
  overall: GroupStats
  by_hospital: { A: GroupStats; B: GroupStats }
  splits: {
    seed: number
    manifest_sha256: string
    patient_overlap: number
    detail: Record<'train' | 'calibration' | 'test', {
      patients: number; sepsis_patients: number; by_hospital: { A: number; B: number }
    }>
  }
}

export type IntegrityKind =
  | 'missing' | 'stale' | 'frozen' | 'implausible' | 'suspicious_change' | 'drift'
// observed = found in recorded data (may be genuine physiology); simulated = VITAL LAB scenario
export type FlagOrigin = 'observed' | 'simulated'
export type IntegrityFlag = {
  measurement: string; hour: number; kind: IntegrityKind; detail: string; origin: FlagOrigin
}

export type PredictResponse = {
  model_id: string
  patient_ref: string
  hour: number
  risk: number | null // null = unavailable; never render as low risk
  calibrated: boolean
  disclaimer: string
}

export type StabilityVerdict =
  | 'stable_under_tested_scenarios'
  | 'verification_recommended'
  | 'risk_unavailable' // must never be rendered as "low risk"

export type StabilityReport = {
  model_id: string
  patient_ref: string
  hour: number
  source: PatientSource
  calibrated: boolean
  baseline_risk: number | null
  scenario_risks: Record<string, number | null>
  empirical_range: [number | null, number | null] // sensitivity over tested scenarios, NOT a CI
  range_note: string
  threshold: number
  instability_delta: number
  policy_source: string
  crosses_threshold: boolean
  measurement_ranking: [string, number][]
  verdict: StabilityVerdict
  disclaimer: string
}

// ---- MONITOR / CORE / LAB routes (backend/src/vitalx/api/predict.py)
export type PatientSource = 'historical' | 'synthetic'
export type Policy = { threshold: number; instability_delta: number; source: string }
export type ActiveModel = { model_id: string; calibrated: boolean; policy: Policy; disclaimer: string }

export type SyntheticPatient = {
  patient_ref: string; source: 'synthetic'; title: string; description: string; hours: number
}
export type HistoricalPatient = {
  patient_ref: string; source: 'historical'; hours: number; hospital: string
  dataset_label_positive: boolean
}
export type PatientList = { synthetic: SyntheticPatient[]; historical: HistoricalPatient[]; note: string }

export const VITALS = ['HR', 'O2Sat', 'Temp', 'SBP', 'MAP', 'Resp'] as const
export type Vital = (typeof VITALS)[number]
export type Series = (number | null)[]

export type Timeline = {
  model_id: string
  patient_ref: string
  source: PatientSource
  calibrated: boolean
  policy: Policy
  hours: number[]
  vitals: Record<Vital, Series>
  risk: Series
  dataset_label: Series | null // null for synthetic cases
  flags: IntegrityFlag[]
  notes: string[]
  disclaimer: string
}

export type FaultKind = 'dropout' | 'stale' | 'scale' | 'drift' | 'spike'
export type Scenario = {
  id: string; measurement: string; kind: FaultKind; params: Record<string, number>; rationale: string
}
export type ScenarioPanel = {
  hour: number; scenarios: Scenario[]; note: string
  bounds: Record<FaultKind, Record<string, [number, number]>>
  measurements: string[]
}

export type Perturbation = {
  model_id: string
  patient_ref: string
  source: PatientSource
  hour: number
  scenario_id: string
  measurement: string
  hours: number[]
  baseline_values: Series
  perturbed_values: Series
  baseline_risk: Series
  perturbed_risk: Series
  simulated_flags: IntegrityFlag[]
  note: string
}

// ---- CORE / EVIDENCE / GUARD presentation routes (backend/src/vitalx/api/workspace.py)
export type FoldMetrics = { fold: number; rows: number; positives: number; auroc: number; auprc: number; brier: number; ece: number }
export type SplitMetrics = { rows: number; positives: number; auroc: number; auprc: number; brier: number; ece: number }
export type DevelopmentReport = {
  scope: string; config_hash: string; train_patients: number; train_rows: number
  cv_folds: FoldMetrics[]; cv_mean: { auroc: number; auprc: number; brier: number; ece: number }
  calibration_patients?: number
  calibration_split?: { uncalibrated: SplitMetrics; calibrated_in_sample: SplitMetrics }
  calibration_note?: string; seconds: number; model_id: string
  config: { model: string; seed: number; feature_version: string; cv_folds: number; calibration: string; params: Record<string, unknown> }
}
export type PolicyReport = {
  model_id: string; threshold: number; target_sensitivity: number; instability_delta: number
  instability_delta_rule: string; derived_on: string; note: string
  operating_point_in_sample: { sensitivity: number; specificity: number; ppv: number; flagged_fraction: number }
}
export type DryRunSubset = {
  patients: number
  hour_level: (SplitMetrics & { at_threshold: PolicyReport['operating_point_in_sample'] }) | string
  patient_level: {
    septic_patients: number; septic_flagged_before_onset: number; median_lead_hours_first_alert: number | null
    non_septic_patients: number; non_septic_with_any_alert: number; non_septic_flagged_hours_per_24h: number
  }
}
export type DryRun = { scope: string; patients: number; positive_from_hour_1: number; threshold: number; subsets: Record<string, DryRunSubset> }
export type Provenance = {
  model_id: string; created_at_utc: string; config_hash: string; calibrated: boolean
  artifact_sha256: string; split_manifest_sha256: string | null; git_commit: string | null; sklearn_version: string
}
export type EvidenceModel = {
  model_id: string; family: string; development: DevelopmentReport | null; policy: PolicyReport | null
  dry_run: DryRun | null; test: Record<string, unknown> | null; provenance: Provenance | null
}
export type EvidenceSummary = {
  active_model: string | null; models: EvidenceModel[]
  protocol: { path: string; sha256: string | null }
  features: { version: string; count: number }
  test_evaluation: 'pending' | 'complete'; note: string
}
export type GuardDetector = { kind: IntegrityKind; enabled: boolean; rule: string; status?: string | null; [k: string]: unknown }
export type GuardConfig = { detectors: GuardDetector[]; note: string }
