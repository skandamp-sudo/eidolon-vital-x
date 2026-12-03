import { useState, type CSSProperties } from 'react'
import type { EvidenceSummary } from '../../api/types'
import { activeOf, FAMILY } from '../../lib/evidence'
import { pct } from '../../lib/format'
import './research.css'

/** Schematic symbols describe transformations. They do not encode observed values or fitted tree structure. */
function MethodDiagram({ stage, family }: { stage: number; family?: string }) {
  if (stage === 2 && family !== 'hgb') {
    return <div className="method-name">{family ? FAMILY[family] ?? family : 'Model unavailable'}</div>
  }
  return <svg className="method-diagram" viewBox="0 0 340 140" aria-hidden="true">
    <g fill="none" stroke="currentColor" strokeWidth="2">
      {stage === 0 && [0,1,2,3].map(row => <g key={row} transform={`translate(0,${row*25})`}>
        <path d="M34 31H299" opacity=".2" strokeDasharray="2 7"/>
        {[0,1,2,3,4,5,6,7].filter(c => (row+c)%4!==2).map(c => <circle key={c} cx={44+c*34} cy="31" r="4" fill="currentColor"/>)}
      </g>)}
      {stage === 1 && <><path d="M42 100H302M220 24V110" opacity=".5"/><path d="M48 80H87V72H124V85H159V47H198V61H220"/><path d="M48 112H220" strokeWidth="4"/><path d="M233 60H262V43H296" strokeDasharray="3 6" opacity=".3"/></>}
      {stage === 2 && [0,1,2].map(i => <g key={i} transform={`translate(${i*106},0)`} opacity={1-i*.13}>
        <path d="M64 33L42 64L26 98M42 64L56 98M64 33L86 64L73 98M86 64L101 98"/>
        {[[64,33],[42,64],[86,64]].map(([x,y]) => <circle key={x} cx={x} cy={y} r="6" fill="var(--surface)"/>)}
        {[26,56,73,101].map(x=><rect key={x} x={x-3} y="95" width="6" height="6" fill="currentColor"/>)}
      </g>)}
      {stage === 3 && <><path d="M44 17V114H299" opacity=".5"/><path d="M49 102H87L111 90H143L171 74H194L221 51H247L279 29H297" strokeWidth="4"/></>}
      {stage === 4 && <><path d="M30 80H310" strokeWidth="3"/><path d="M196 30V104" stroke="var(--alert)" strokeDasharray="4 5"/><circle cx="143" cy="80" r="10" fill="var(--surface)"/><path d="M30 95V85M310 95V85" opacity=".5"/></>}
      {stage === 5 && <><path d="M29 70H85M85 70Q117 70 133 34H217M85 70H217M85 70Q117 70 133 106H217" opacity=".7"/>
        {[34,70,106].map((y,i)=><g key={y}><circle cx="222" cy={y} r="5"/><path d={`M231 ${y}H${[268,306,285][i]}`} strokeWidth="4"/></g>)}</>}
    </g>
  </svg>
}

export function Pipeline({ ev }: { ev: EvidenceSummary }) {
  const [selected, setSelected] = useState(2)
  const active = activeOf(ev)
  const stages = [
    ['Measurements', 'Hourly ICU record', 'Each patient contributes an ordered history of vital signs, laboratory observations and admission details. Gaps are carried forward as information about when a signal was last observed.','Input', 'Observed history'],
    ['Features', 'Causal temporal features', 'At each hour the feature builder combines the latest recorded values, their age and recent vital-sign means within the same stay. Later observations cannot enter that row.',ev.features.version, `${ev.features.count} features`],
    ['Estimator', active ? FAMILY[active.family] ?? active.family : 'Model unavailable', active?.family === 'hgb' ? 'HistGradientBoosting adds the contributions of a sequence of decision trees. Each tree splits features into branches and contributes a leaf value to the raw prediction.' : 'The configured estimator maps causal features to a raw risk score.', 'Training partition', active?.development ? `${active.development.train_patients.toLocaleString()} patients` : 'Count unavailable'],
    ['Calibration', 'Isotonic calibration', 'A monotone mapping learned on calibration patients converts raw model scores into calibrated risk estimates.', 'Calibration partition', active?.development?.calibration_patients?.toLocaleString() ?? 'Count unavailable'],
    ['Risk', 'Hourly sepsis risk', 'Compare the calibrated estimate to the experimental operating threshold. It was chosen on the calibration partition and is specific to this model.', 'Alert threshold', pct(active?.policy?.threshold)],
    ['Stability', 'Controlled sensor faults', 'Lab copies the history through the selected hour, perturbs a measurement and repeats prediction. The observed spread, threshold crossing and unscorable outcomes determine the verification verdict.', 'Instability margin', pct(active?.policy?.instability_delta)],
  ]
  const colors = ['var(--turquoise-ink)','var(--teal-mark)','var(--orchid-ink)','var(--rose-ink)','var(--coral-ink)','var(--peach-ink)']
  const stageStyle = (i:number) => ({'--stage-color': colors[i]} as CSSProperties)
  const step = stages[selected]
  return <section className="method-plate" aria-label="Interactive model pipeline">
    <nav className="method-stages" aria-label="Inspect a pipeline stage">{stages.map(([title],i)=><button style={stageStyle(i)} key={title} type="button" aria-pressed={selected===i} onClick={()=>setSelected(i)}>
      <span>{String(i+1).padStart(2,'0')}</span>{title}
    </button>)}</nav>
    <div className="method-body" style={stageStyle(selected)}>
      <figure><MethodDiagram stage={selected} family={active?.family}/><figcaption>Conceptual diagram · {step[0]}</figcaption></figure>
      <div className="method-description" aria-live="polite"><p className="research-label">Pipeline / {String(selected+1).padStart(2,'0')}</p>
        <h2>{step[1]}</h2><p>{step[2]}</p><dl><dt>{step[3]}</dt><dd>{step[4]}</dd></dl>
      </div>
    </div>
  </section>
}
