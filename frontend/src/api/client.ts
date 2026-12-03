import type {
  ActiveModel, DatasetSummary, EvidenceSummary, GuardConfig, PatientList, Perturbation,
  ScenarioPanel, StabilityReport, Timeline,
} from './types'

export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const UNREACHABLE = 'The backend is not reachable on 127.0.0.1:8000. Start it, then retry.'

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let r: Response
  try {
    r = await fetch(path, { ...init, headers: { 'content-type': 'application/json' } })
  } catch (e) {
    if (init?.signal?.aborted) throw e
    throw new ApiError(0, UNREACHABLE)
  }
  if (r.status === 502 || r.status === 504) throw new ApiError(0, UNREACHABLE) // dev proxy: no backend
  if (!r.ok) {
    let detail = r.statusText
    try {
      const body = await r.json()
      if (typeof body?.detail === 'string') detail = body.detail
    } catch { /* non-JSON error body */ }
    throw new ApiError(r.status, detail)
  }
  return r.json() as Promise<T>
}

const q = (o: Record<string, string | number>) =>
  new URLSearchParams(Object.entries(o).map(([k, v]) => [k, String(v)])).toString()

type ScenarioIn = { measurement: string; kind: string; params: Record<string, number> }

export const api = {
  health: () => call<{ status: string }>('/api/health'),
  model: () => call<ActiveModel>('/api/core/model'),
  dataset: () => call<DatasetSummary>('/api/dataset/summary'),
  evidence: () => call<EvidenceSummary>('/api/evidence/summary'),
  guard: () => call<GuardConfig>('/api/guard/config'),
  patients: () => call<PatientList>('/api/monitor/patients'),
  timeline: (model_id: string, patient_ref: string) =>
    call<Timeline>(`/api/monitor/timeline?${q({ model_id, patient_ref })}`),
  scenarios: (hour: number, signal?: AbortSignal) => call<ScenarioPanel>(`/api/lab/scenarios?${q({ hour })}`, { signal }),
  stability: (model_id: string, patient_ref: string, hour: number, scenarios: ScenarioIn[], signal?: AbortSignal) =>
    call<StabilityReport>('/api/lab/stability', {
      method: 'POST', signal, body: JSON.stringify({ model_id, patient_ref, hour, scenarios }),
    }),
  perturb: (model_id: string, patient_ref: string, hour: number, scenario: ScenarioIn, signal?: AbortSignal) =>
    call<Perturbation>('/api/lab/perturb', {
      method: 'POST', signal, body: JSON.stringify({ model_id, patient_ref, hour, scenario }),
    }),
}
