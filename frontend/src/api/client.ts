import {judgeRequest} from './judgeAccess'
import {track} from './activity'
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

const UNREACHABLE = 'The research API is unavailable. Retry when the service is reachable.'

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const finish=track(path)
  let r: Response
  try {
    const route = judgeRequest(path)
    r = await fetch(route.url, { ...init, headers: { ...route.headers, 'content-type': 'application/json' } })
  } catch (e) {
    finish(init?.signal?.aborted?'Cancelled':'Unreachable')
    if (init?.signal?.aborted) throw e
    throw new ApiError(0, UNREACHABLE)
  }
  if (!r.ok)finish('HTTP '+r.status)
  if (r.status === 502 || r.status === 504) throw new ApiError(0, UNREACHABLE) // dev proxy: no backend
  if (!r.ok) {
    let detail = r.statusText
    try {
      const body = await r.json()
      if (typeof body?.detail === 'string') detail = body.detail
    } catch { /* non-JSON error body */ }
    throw new ApiError(r.status, detail)
  }
  try {const data=await r.json() as T;finish('Returned');return data}
  catch(e){finish(init?.signal?.aborted?'Cancelled':'Unreadable response');throw e}
}

// Compare aggregate JSON independently of object key order. No patient records enter the UI.
function sameReport(a:unknown,b:unknown):boolean {
  if(a===b)return true
  if(!a || !b || typeof a!=='object' || typeof b!=='object' || Array.isArray(a)!==Array.isArray(b))return false
  const left=a as Record<string,unknown>, right=b as Record<string,unknown>
  return Object.keys(left).length===Object.keys(right).length &&
    Object.keys(left).every(key=>Object.hasOwn(right,key) && sameReport(left[key],right[key]))
}

async function evidence(): Promise<EvidenceSummary> {
  const live=await call<EvidenceSummary>('/api/evidence/summary')
  if(live.test_evaluation!=='complete')return live
  const {default:published}=await import('../../../experiments/equilibrium/heldout.json')
  const verified=Object.values(published.models).every(expected=>{
    const m=live.models.find(row=>row.model_id===expected.model_id)
    return m?.policy?.threshold===expected.threshold && m.provenance?.artifact_sha256===expected.artifact_sha256 &&
      sameReport(m.test,expected)
  })
  if(!verified || live.protocol.sha256!=='38e745b190b87bee586fd00d5f91ca32362c01db9366d9f2a5a9ccbcee00b0cf')
    throw new ApiError(409,'Evaluation records could not be verified against the frozen joint report and protocol.')
  return live
}

const q = (o: Record<string, string | number>) =>
  new URLSearchParams(Object.entries(o).map(([k, v]) => [k, String(v)])).toString()

export const localResearch = import.meta.env.MODE === 'livewire' &&
  ['localhost','127.0.0.1','[::1]'].includes(window.location.hostname)

export function researchPost<T>(route:'lab/physical'|'lab/flip'|'guard/research', body:object, signal:AbortSignal) {
  return call<T>('/api/'+route,{method:'POST',body:JSON.stringify(body),signal})
}

type ScenarioIn = { measurement: string; kind: string; params: Record<string, number> }

export const api = {
  health: () => call<{ status: string }>('/api/health'),
  model: () => call<ActiveModel>('/api/core/model'),
  dataset: () => call<DatasetSummary>('/api/dataset/summary'),
  evidence,
  guard: () => call<GuardConfig>('/api/guard/config'),
  patients: () => call<PatientList>('/api/monitor/patients'),
  timeline: (model_id: string, patient_ref: string, signal?: AbortSignal) =>
    call<Timeline>(`/api/monitor/timeline?${q({ model_id, patient_ref })}`,{signal}),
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
