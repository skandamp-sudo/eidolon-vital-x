import { useState } from 'react'
import result from '../../../../experiments/equilibrium/heldout.json'
import type { EvidenceSummary } from '../../api/types'
import { pct } from '../../lib/format'

const groups = {
  all: 'All stays', A: 'Hospital A', B: 'Hospital B',
  all_excluding_positive_from_hour_1: 'All, excluding positive at first row',
  A_excluding_positive_from_hour_1: 'Hospital A, excluding positive at first row',
  B_excluding_positive_from_hour_1: 'Hospital B, excluding positive at first row',
} as const
const metrics = {auroc:'AUROC', auprc:'Average precision', brier:'Brier score', ece:'Calibration error', utility:'Normalized utility'}

export function HeldoutResults({ev}: {ev: EvidenceSummary}) {
  const [group,setGroup] = useState<keyof typeof groups>('all')
  const [metric,setMetric]=useState<keyof typeof metrics>('auroc')
  const [modelIndex,setModelIndex]=useState(1)
  const models = Object.values(result.models)
  const matches = models.every(m=>ev.models.some(live=>live.model_id===m.model_id && live.test?.freeze_sha256===result.freeze_sha256))
  if (!matches) return <section className="research-plate"><h2>Independent evaluation</h2><p>The connected API has no matching pair of frozen reports.</p></section>
  const chosen=models[modelIndex], estimate=chosen.subsets[group].metrics[metric]
  const bounds=models.flatMap(m=>m.subsets[group].metrics[metric].ci95)
  const lo=Math.min(...bounds),hi=Math.max(...bounds),pos=(v:number)=>8+84*(v-lo)/(hi-lo||1)
  const secondary = result.secondary
  const v1 = secondary.policies.A
  return <section className="research-plate space-y-4" aria-labelledby="independent-results">
    <p className="research-label">Independent held-out evaluation · {result.patients.toLocaleString()} stays</p>
    <h2 id="independent-results">Performance at the frozen operating point</h2>
    <label>Patient subset <select className="rounded border border-line bg-surface p-2" value={group} onChange={e=>setGroup(e.target.value as keyof typeof groups)}>
      {Object.entries(groups).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
    <p>{models[0].subsets[group].patients.toLocaleString()} stays and {models[0].subsets[group].hours.toLocaleString()} recorded hours. Parentheses show 95% intervals from 1,000 whole-patient bootstrap samples.</p>
    <div className="syn-evidence"><div><label>Inspect metric <select value={metric} onChange={e=>setMetric(e.target.value as keyof typeof metrics)}>{Object.entries(metrics).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <label>Inspect model <select value={modelIndex} onChange={e=>setModelIndex(Number(e.target.value))}>{models.map((m,i)=><option value={i} key={m.model_id}>{m.model_id.split('-')[0]}</option>)}</select></label>
      <strong>{estimate.point.toFixed(4)}</strong><p>95% patient-cluster interval {estimate.ci95.map(v=>v.toFixed(4)).join(' – ')}</p></div>
      <div aria-label="Model confidence intervals">{models.map((m,i)=>{const e=m.subsets[group].metrics[metric];return <button key={m.model_id} aria-pressed={i===modelIndex} onPointerEnter={()=>setModelIndex(i)} onFocus={()=>setModelIndex(i)} onClick={()=>setModelIndex(i)} className="syn-whisker">
      <span>{m.model_id.split('-')[0]} · {e.point.toFixed(4)}</span><i><b style={{left:pos(e.ci95[0])+'%',width:pos(e.ci95[1])-pos(e.ci95[0])+'%'}}/><em style={{left:pos(e.point)+'%'}}/></i></button>})}
      <small>Shared scale {lo.toFixed(4)} – {hi.toFixed(4)} · points are estimates</small></div></div>
    <details className="syn-provenance"><summary>Metric provenance</summary><p>{groups[group]} · {chosen.subsets[group].hours.toLocaleString()} recorded hours · 1,000 patient-cluster bootstrap draws.</p><p>Model {chosen.model_id}</p><p>Freeze SHA-256 {result.freeze_sha256}</p><p>Model SHA-256 {chosen.artifact_sha256}</p></details>
    <div className="overflow-x-auto"><table className="w-full text-sm text-left">
      <thead><tr><th>Measure</th>{models.map(m=><th key={m.model_id}>{m.model_id.startsWith('hgb')?'HGB':'Logistic regression'}</th>)}</tr></thead>
      <tbody>{(Object.keys(metrics) as (keyof typeof metrics)[]).map(k=><tr key={k}><th scope="row">{metrics[k]}</th>
        {models.map(m=>{const v=m.subsets[group].metrics[k];return <td key={m.model_id}>{v.point.toFixed(4)} ({v.ci95.map(n=>n.toFixed(4)).join('–')})</td>})}</tr>)}
        <tr><th scope="row">PPV at threshold</th>{models.map(m=><td key={m.model_id}>{pct(m.subsets[group].at_threshold.ppv,2)}</td>)}</tr>
        <tr><th scope="row">Flagged hours per 24 h in never-septic stays</th>{models.map(m=><td key={m.model_id}>{m.subsets[group].patient_level.non_septic_flagged_hours_per_24h.toFixed(2)}</td>)}</tr>
      </tbody></table></div>
    <h3 className="font-semibold">Verification on the 200-stay fault sample</h3>
    <p>V1 requested review for {v1.requests} stays and left {pct(v1.coverage.point,1)} automatic (95% interval {v1.coverage.ci95.map(n=>pct(n,1)).join('–')}). All {secondary.induced} newly incorrect decisions triggered review. Among retained scenarios, {v1.retained_errors} of {v1.retained_scorable.toLocaleString()} were already incorrect.</p>
    <p className="t-small">Half the stays eventually had sepsis. The sampling rule assessed them before the first positive label. All selected hours were label-negative, so this panel cannot establish capture of a missed positive alert.</p>
  </section>
}
