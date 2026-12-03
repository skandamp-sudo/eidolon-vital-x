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

// Contracts for future endpoints (not served yet).
export type IntegrityKind = 'missing' | 'stale' | 'implausible' | 'suspicious_change'
export type IntegrityFlag = { measurement: string; hour: number; kind: IntegrityKind; detail: string }

export type StabilityVerdict =
  | 'stable_under_tested_scenarios'
  | 'verification_recommended'
  | 'risk_unavailable' // must never be rendered as "low risk"

export type StabilityReport = {
  baseline_risk: number
  scenario_risks: Record<string, number>
  empirical_range: [number, number] // sensitivity over tested scenarios, NOT a confidence interval
  threshold: number
  crosses_threshold: boolean
  measurement_ranking: [string, number][]
  verdict: StabilityVerdict
}
