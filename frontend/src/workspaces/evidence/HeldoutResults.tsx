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
  const models = Object.values(result.models)
  const matches = models.every(m=>ev.models.some(live=>live.model_id===m.model_id && live.test?.freeze_sha256===result.freeze_sha256))
  if (!matches) return <section className="research-plate"><h2>Independent evaluation</h2><p>The connected API has no matching pair of frozen reports.</p></section>
  const secondary = result.secondary
  const v1 = secondary.policies.A
  return <section className="research-plate space-y-4" aria-labelledby="independent-results">
    <p className="research-label">Independent held-out evaluation · {result.patients.toLocaleString()} stays</p>
    <h2 id="independent-results">Performance at the frozen operating point</h2>
    <label>Patient subset <select className="rounded border border-line bg-surface p-2" value={group} onChange={e=>setGroup(e.target.value as keyof typeof groups)}>
      {Object.entries(groups).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
    <p>{models[0].subsets[group].patients.toLocaleString()} stays and {models[0].subsets[group].hours.toLocaleString()} recorded hours. Parentheses show 95% intervals from 1,000 whole-patient bootstrap samples.</p>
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
