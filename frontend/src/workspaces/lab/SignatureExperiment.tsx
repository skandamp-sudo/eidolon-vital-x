import { useEffect, useRef, useState } from 'react'
import { api } from '../../api/client'
import type { Perturbation, StabilityReport, Timeline } from '../../api/types'
import { TimeChart } from '../../charts/TimeChart'
import { Button, LoadError } from '../../components/ui/kit'
import { pct } from '../../lib/format'
import { errorOf, type Load } from '../../state/load'

const fault = { measurement: 'Temp', kind: 'scale', params: { start_hour: 43, factor: 0.85 } }
type Result = { report: StabilityReport; perturbed: Perturbation }

export function SignatureExperiment({ tl, reveal }: { tl: Timeline; reveal: () => void }) {
  const [state, setState] = useState<Load<Result> | null>(null)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])

  async function apply() {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setState({ state: 'loading' })
    try {
      const [perturbed, report] = await Promise.all([
        api.perturb(tl.model_id, 'SYN-002', 48, fault, controller.signal),
        api.stability(tl.model_id, 'SYN-002', 48, [fault], controller.signal),
      ])
      if (!controller.signal.aborted) setState({ state: 'ready', data: { report, perturbed } })
    } catch (e) {
      if (!controller.signal.aborted) setState(errorOf(e))
      controller.abort()
    }
  }
  const result = state?.state === 'ready' ? state.data : null
  const base = result ? result.report.baseline_risk : tl.risk[tl.hours.indexOf(48)]
  const alt = result ? result.report.scenario_risks[result.perturbed.scenario_id] : undefined
  const threshold = result?.report.threshold ?? tl.policy.threshold
  const max = Math.max(threshold, base ?? 0, alt ?? 0) * 1.25
  const x = (r: number) => 100 * r / max

  return <section className="vx-experiment surface" aria-label="Signature temperature experiment">
    <div className="vx-exp-intro">
      <div className="vx-cap">Synthetic experiment · SYN-002 · Hour 48</div>
      <h2>One sensor changes the alert</h2>
      <p>Scale the recorded temperature by 0.85 from hour 43. The model sees the altered readings on a copy of the same synthetic stay.</p>
    </div>
    <div className="vx-exp-body">
      <div className="vx-reading"><small>Original risk</small><strong>{pct(base, 3)}</strong></div>
      <span aria-hidden="true" className="vx-arrow">→</span>
      <div className="vx-reading"><small>Altered sensor</small><strong className="vx-altered">{result ? pct(alt, 3) : '—'}</strong></div>
    </div>
    <div className="vx-transform" role="img" aria-label={`Original ${pct(base, 3)}, alert threshold ${pct(threshold, 3)}, altered ${result ? pct(alt, 3) : 'pending'}`}>
      <i className="vx-transform-cut" style={{left: x(threshold)+'%'}} />
      {base != null && <i className="vx-transform-origin" style={{ left: x(base)+'%' }} />}
      {base != null && <i className="vx-transform-marker" style={{left: x(alt ?? base)+'%', opacity: alt == null ? 0 : 1}} />}
    </div>
    <p className="t-small">Dashed line · experimental alert threshold {pct(threshold, 3)}</p>
    {result && <p role="status" className="vx-verdict">{result.report.crosses_threshold ? 'Crossed the alert threshold' : 'Stayed on the same side of the threshold'} · {result.report.verdict.replaceAll('_',' ')}</p>}
    {state?.state === 'error' && <LoadError {...state} onRetry={apply} />}
    <div className="vx-controls"><Button variant="primary" onClick={apply} disabled={state?.state === 'loading'}>{state?.state === 'loading' ? 'Applying fault…' : result ? 'Repeat experiment' : 'Apply temperature under-read'}</Button>
      {result && <Button onClick={reveal}>Explore all 36 faults →</Button>}
    </div>
    {result && <TimeChart title="Original and altered risk through hour 48" height={172} hours={result.perturbed.hours} threshold={{value:threshold,label:'Alert threshold'}} lines={[
      {key:'original',label:'Original',color:'var(--teal-mark)',values:result.perturbed.baseline_risk},
      {key:'altered',label:'Temperature under-read',color:'var(--amber-mark)',dashed:true,values:result.perturbed.perturbed_risk},
    ]} yFormat={v=>pct(v,1)} />}
  </section>
}
