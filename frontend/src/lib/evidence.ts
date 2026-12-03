import type { EvidenceModel, EvidenceSummary } from '../api/types'

export const FAMILY: Record<string, string> = { hgb: 'Gradient-boosted trees', logistic: 'Logistic regression' }

export function activeOf(ev: EvidenceSummary): EvidenceModel | undefined {
  return ev.models.find((m) => m.model_id === ev.active_model)
}
