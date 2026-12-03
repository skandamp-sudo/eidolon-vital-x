import type { Scenario, StabilityReport } from '../../api/types'

export function faultLabel(s: Scenario) {
  if (s.kind === 'scale') return s.params.factor < 1 ? 'Under-read' : 'Over-read'
  return { dropout: 'Dropout', stale: 'Stuck', drift: 'Drift', spike: 'Spike' }[s.kind]
}

// The API serializes scenario probabilities to five decimals. Near that boundary
// the exact per-scenario side cannot be recovered from the rounded display value.
export function crossing(risk: number | null, report: StabilityReport) {
  const base = report.baseline_risk
  if (risk == null || base == null) return undefined
  if (!report.crosses_threshold) return false
  if ([risk, base].some(v => Math.abs(v - report.threshold) <= 0.000005)) return undefined
  return (risk >= report.threshold) !== (base >= report.threshold)
}
