import {useState} from 'react'
import development from '../../../../experiments/equilibrium/development.json'
import { pct } from '../../lib/format'

const labels = {
  A: 'V1, frozen', B: 'Any crossing', C: 'Crossing on a flagged channel',
  D10: 'Ranked, 10% budget', D25: 'Ranked, 25% budget',
}

export function PolicyComparison() {
  const [rule,setRule]=useState<keyof typeof labels>('A')
  const row=development.policies[rule]
  return <section className="research-plate space-y-4" aria-labelledby="policy-comparison">
    <p className="research-label">Exploratory calibration study · {development.stays} additional stays</p>
    <h2 id="policy-comparison">What did fewer reviews cost?</h2>
    <p>Each stay contributed one hour and 36 simulated faults. The crossing-only rule kept all {development.induced} newly incorrect decisions in review, but many more already-incorrect predictions remained automatic. No candidate met the prespecified selection criteria.</p>
    <label className="syn-field">Inspect review policy <select value={rule} onChange={e=>setRule(e.target.value as typeof rule)}>{Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    <p>{row.requests} reviews · {pct(row.coverage.point,2)} automatic coverage · {row.retained_errors} incorrect of {row.retained_scorable} retained fault decisions · {row.missed} newly wrong decisions missed.</p>
    <div className="overflow-x-auto"><table className="w-full text-left text-sm">
      <caption className="text-left font-semibold">Verification workload and errors on retained fault decisions</caption>
      <thead><tr>{['Rule','Reviews','Automatic coverage','New errors missed','Retained error'].map(h=><th scope="col" key={h}>{h}</th>)}</tr></thead>
      <tbody>{(Object.keys(labels) as (keyof typeof labels)[]).map(key=>{
        const row=development.policies[key]
        return <tr key={key}><th className="py-2" scope="row">{labels[key]}</th><td>{row.requests}/{development.stays}</td>
          <td><span className="coverage-ink">{pct(row.coverage.point,1)}<progress aria-label={labels[key]+' retained coverage'} value={row.coverage.point} max={1}/></span></td><td>{row.missed}/{development.induced}</td><td>{pct(row.selective_error.point,2)}</td></tr>
      })}</tbody></table></div>
    <p className="t-small">Review and coverage count stays. Retained error counts incorrect fault decisions among scorable decisions left automatic. A review request earns no accuracy credit. All rules preserve the recorded alert.</p>
  </section>
}
