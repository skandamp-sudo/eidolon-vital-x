import { useEffect, useRef, useState } from 'react'
import {snapshot} from '../../state/investigation'
import { api } from '../../api/client'
import type { Perturbation, StabilityReport, Timeline } from '../../api/types'
import { TimeChart } from '../../charts/TimeChart'
import { Button, LoadError } from '../../components/ui/kit'
import { useApp } from '../../state/context'
import { num, pct } from '../../lib/format'
import { errorOf, type Load } from '../../state/load'

const fault = { measurement: 'Temp', kind: 'scale', params: { start_hour: 43, factor: 0.85 } }
type Result = { report: StabilityReport; perturbed: Perturbation }

export function SignatureExperiment({ tl, reveal, paused = false }: { tl: Timeline; paused?: boolean; reveal: () => void }) {
  const [state, setState] = useState<Load<Result> | null>(null)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])

  const {setLatest,setMeasurement,setFamily,setPlaying} = useApp()
  const observation = tl.hours.reduce((last, h, i) => h >= 43 && h <= 48 && tl.vitals.Temp[i] != null ? i : last, -1)
  const observedHour = tl.hours[observation]
  const [step, setStep] = useState(0)
  const skip = useRef(false)
  useEffect(() => {
    if (state?.state !== 'ready' || paused || step >= 3) return
    const timer = setTimeout(() => setStep(n => Math.min(3, n + 1)), 420)
    return () => clearTimeout(timer)
  }, [step, state, paused])

  async function apply() {
    setPlaying(false);setMeasurement('Temp');setFamily('Under-read')
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    skip.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setLatest(null)
    setStep(0)
    setState({ state: 'loading' })
    try {
      const [perturbed, report] = await Promise.all([
        api.perturb(tl.model_id, 'SYN-002', 48, fault, controller.signal),
        api.stability(tl.model_id, 'SYN-002', 48, [fault], controller.signal),
      ])
      if (!controller.signal.aborted) {
        if ([report, perturbed].some(r => r.model_id !== tl.model_id || r.patient_ref !== 'SYN-002' || r.hour !== 48) ||
            !Object.hasOwn(report.scenario_risks, perturbed.scenario_id)) throw Error('Experiment response does not match this case')
        setLatest(snapshot(perturbed,report,'Temperature under-read ×0.85 from hour 43'))
        setState({ state: 'ready', data: { report, perturbed } })
        setStep(skip.current ? 3 : 1)
      }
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
    <div className="vx-exp-layout"><div className="vx-exp-intro">
      <div className="vx-cap">Synthetic experiment · SYN-002 · Hour 48</div>
      <h2>One sensor changes the alert</h2>
      <p>Scale the recorded temperature by 0.85 from hour 43. The model sees the altered readings on a copy of the same synthetic stay.</p>
    </div>
    <div className="thermograph">
      <span className="vx-cap">Temperature · fault window</span>
      <h3>{observation >= 0 ? 'Last reading · hour '+observedHour : 'No temperature observed'}</h3>
      <div className="thermograph-trace" aria-hidden="true">
        {tl.hours.map((h,i)=>{
          if(h<43 || h>48)return null
          const original=tl.vitals.Temp[i], altered=result?.perturbed.perturbed_values[result.perturbed.hours.indexOf(h)]
          return <div key={h}><strong>{original==null?'—':num(original,2)}</strong><span className={original==null?'empty':'dot'}/>
            {result && altered!=null && <em>{num(altered,2)}</em>}<small>H{h}</small></div>
        })}
      </div>
      <p>Recorded °C{result?' · Altered °C shown beneath the markers':''} · Dash means missing</p>
    </div></div>
    <div className="vx-exp-body">
      <div className="vx-reading"><small>Original risk</small><strong>{pct(base, 3)}</strong><span className="prism-temp">{observation < 0 ? 'No temperature observed in window' : num(tl.vitals.Temp[observation],2)+' °C at hour '+observedHour}</span></div>
      <span aria-hidden="true" className="vx-arrow">→</span>
      <div className="vx-reading"><small>Perturbed risk</small><strong className="vx-altered">{result && step >= 2 ? pct(alt, 3) : '—'}</strong>{result && <span className="prism-temp prism-revealed">{observation < 0 ? 'No temperature observed in window' : num(result.perturbed.perturbed_values[result.perturbed.hours.indexOf(observedHour)],2)+' °C at hour '+observedHour}</span>}</div>
    </div>
    {observedHour !== 48 && observation >= 0 && <p className="t-small">Temperature is missing at hour 48. The readings above use the last observed temperature in the fault window. Both risks refer to hour 48.</p>}
    <div className="vx-transform" role="img" aria-label={`Original ${pct(base, 3)}, alert threshold ${pct(threshold, 3)}, altered ${result ? pct(alt, 3) : 'pending'}`}>
      <i className="vx-transform-cut" style={{left: x(threshold)+'%'}} />
      {base != null && <i className="vx-transform-origin" style={{ left: x(base)+'%' }} />}
      {base != null && <i className="vx-transform-marker" style={{left: x(alt ?? base)+'%', opacity: alt == null || step < 2 ? 0 : 1}} />}
    </div>
    <p className="t-small">Dashed line · experimental alert threshold {pct(threshold, 3)}</p>
    {result && step === 3 && <p role="status" className="vx-verdict">{result.report.crosses_threshold ? 'Crossed the alert threshold' : 'Stayed on the same side of the threshold'} · {result.report.verdict.replaceAll('_',' ')}</p>}
    {state?.state === 'error' && <LoadError {...state} onRetry={apply} />}
    <div className="vx-controls"><Button variant="primary" onClick={apply} disabled={state?.state === 'loading' || (!!result && step < 3)}>{state?.state === 'loading' ? 'Applying fault…' : result && step < 3 ? 'Revealing result…' : result ? 'Repeat experiment' : 'Apply temperature under-read'}</Button>
      {state && state.state !== 'error' && step < 3 && <Button onClick={() => { skip.current=true; if (result) setStep(3) }}>Skip reveal</Button>}
      {result && step === 3 && <Button onClick={reveal}>Explore all 36 faults →</Button>}
    </div>
    {result && step === 3 && <TimeChart title="Original and altered risk through hour 48" height={172} hours={result.perturbed.hours} threshold={{value:threshold,label:'Alert threshold'}} lines={[
      {key:'original',label:'Original',color:'var(--teal-mark)',values:result.perturbed.baseline_risk},
      {key:'altered',label:'Temperature under-read',color:'var(--amber-mark)',dashed:true,values:result.perturbed.perturbed_risk},
    ]} yFormat={v=>pct(v,1)} />}
  </section>
}
