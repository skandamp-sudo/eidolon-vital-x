import { useState } from 'react'
import report from './calibration-audit.json'

const charts = {
  roc: ['ROC', 'False-positive rate', 'True-positive rate'],
  pr: ['Precision–recall', 'Recall', 'Precision'],
  calibration: ['Calibration', 'Mean predicted probability', 'Observed positive fraction'],
  risk_coverage: ['Risk versus coverage', 'Retained fraction of assessments', 'Error fraction among retained decisions'],
} as const

export function CalibrationAudit() {
  const [fault,setFault]=useState(0),[signal,setSignal]=useState(0)
  const [chart, setChart] = useState<keyof typeof charts>('roc')
  const [point, setPoint] = useState(0)
  const points = report[chart]
  const [title, horizontal, vertical] = charts[chart]
  return <section className="research-plate space-y-4" aria-labelledby="audit-heading">
    <p className="research-label">Recorded calibration analysis · 24 selected stays</p>
    <h2 id="audit-heading">How often did a fault change the decision?</h2>
    <p>At the final recorded hour, {report.crossings} of {report.scenarios} single-fault decisions crossed the alert threshold.
      The panel requested verification for {report.requests} of {report.assessments} stays. Only one stay retained an automatic prediction.</p>
    <p className="t-small">Patient bootstrap 95% intervals for this selected sample: {(100*report.intervals.crossing[0]).toFixed(1)}–{(100*report.intervals.crossing[1]).toFixed(1)}% of scenario decisions crossed;
      {' '}{(100*report.intervals.verification[0]).toFixed(1)}–{100*report.intervals.verification[1]}% of stays required review. Half the stays were selected for sepsis. Calibration used these patients.</p>
    <figure><figcaption className="font-semibold">Verification burden with 95% patient bootstrap interval</figcaption>
      <svg viewBox="0 0 360 42" className="w-full max-w-xl" role="img" aria-label={`Verification fraction ${report.requests}/${report.assessments}; interval ${report.intervals.verification.join(" to ")}`}>
        <path d="M12 14H348" stroke="var(--line-strong)" />
        <line x1={12+336*report.intervals.verification[0]} x2={12+336*report.intervals.verification[1]} y1="14" y2="14" stroke="var(--teal-mark)" strokeWidth="5"/>
        <circle cx={12+336*report.requests/report.assessments} cy="14" r="5" fill="currentColor"/>
        <text x="12" y="36" fontSize="11" fill="currentColor">0%</text><text x="348" y="36" textAnchor="end" fontSize="11" fill="currentColor">100%</text>
      </svg></figure>
    <table className="w-full text-left text-sm"><caption className="text-left font-semibold">Matched endpoint comparisons</caption>
      <thead><tr><th>Model and input</th><th>AUROC</th><th>AUPRC</th></tr></thead>
      <tbody>{([['Recorded logistic', report.recorded_logistic], ['Recorded HGB', report.recorded_hgb], ['Corrupted HGB', report.corrupted_hgb]] as const).map(([label,item])=>
        <tr key={label}><th scope="row">{label}</th><td>{item.auroc.toFixed(3)}</td><td>{item.auprc.toFixed(3)}</td></tr>)}</tbody></table>
    <div className="syn-config"><label>Calibration fault <select value={fault} onChange={e=>setFault(Number(e.target.value))}>{report.faults.map((f,i)=><option value={i} key={f}>{f}</option>)}</select></label>
    <label>Signal <select value={signal} onChange={e=>setSignal(Number(e.target.value))}>{report.measurements.map((v,i)=><option value={i} key={v}>{v}</option>)}</select></label>
    <p>{(100*report.mean_absolute_shift[signal][fault]).toFixed(3)} percentage points mean absolute risk change · {report.measurements[signal]} under {report.faults[fault]} · 24 selected calibration stays.</p>
    <p>Recorded HGB AUROC {report.recorded_hgb.auroc} ({report.recorded_hgb.n} hours) · corrupted HGB AUROC {report.corrupted_hgb.auroc} ({report.corrupted_hgb.n} scenario decisions).</p></div>
    <label>Figure <select aria-label="Figure" className="rounded border border-line bg-surface p-2" value={chart} onChange={e=>{setChart(e.target.value as keyof typeof charts); setPoint(0)}}>
      {Object.entries(charts).map(([key,[label]])=><option key={key} value={key}>{label}</option>)}</select></label>
    <figure><figcaption>{vertical} by {horizontal.toLowerCase()}</figcaption>
      <svg viewBox="0 0 360 150" className="w-full max-w-xl" role="img" aria-label={title + '. Both axes range from zero to one. Exact values follow.'}>
        <path d="M26 8 V128 H350" fill="none" stroke="currentColor"/>
        <text x="3" y="18" fill="currentColor" fontSize="12">1</text><text x="13" y="143" fill="currentColor" fontSize="12">0</text><text x="339" y="143" fill="currentColor" fontSize="12">1</text>
        {chart!=='calibration' && <polyline points={points.map(([x,y])=>[26+324*x,128-120*y].join(',')).join(' ')} fill="none" stroke="var(--teal-mark)" strokeWidth="2"/>}
        {points.map(([x,y],i)=><circle key={i} cx={26+324*x} cy={128-120*y} r={point === i ? 4.5 : 2.6} fill={point === i ? 'currentColor' : 'var(--teal-mark)'} onPointerEnter={()=>setPoint(i)} onClick={()=>setPoint(i)}/>)}
      </svg>
      <label className="syn-field">Inspect recorded point <input type="range" min="0" max={points.length-1} value={point} onChange={e=>setPoint(Number(e.target.value))}/></label>
      <p>{horizontal} {points[point][0].toFixed(4)} · {vertical} {points[point][1].toFixed(4)}</p>
    </figure>
    <details><summary>Read figure values</summary><table className="w-full text-sm"><thead><tr><th>{horizontal}</th><th>{vertical}</th></tr></thead><tbody>
      {points.map(([x,y],i)=><tr key={i}><td>{x.toFixed(4)}</td><td>{y.toFixed(4)}</td></tr>)}</tbody></table></details>
    <div className="overflow-x-auto"><table className="w-full text-sm"><caption className="text-left font-semibold">Mean absolute risk shift, percentage points per stay</caption>
      <thead><tr><th>Signal</th>{report.faults.map(f=><th key={f}>{f}</th>)}</tr></thead>
      <tbody>{report.mean_absolute_shift.map((row,i)=><tr key={i}><th>{report.measurements[i]}</th>{row.map((v,j)=><td key={j} className="p-1 text-center" style={{backgroundColor:`color-mix(in srgb, var(--teal-mark) ${Math.min(40,1000*v)}%, transparent)`}}><button type="button" aria-pressed={signal===i && fault===j} aria-label={report.measurements[i]+' '+report.faults[j]} onClick={()=>{setSignal(i);setFault(j)}}>{(100*v).toFixed(2)}</button></td>)}</tr>)}</tbody></table></div>
    <p className="t-small">Across the full recorded histories, all {report.patient_level.septic_patients} septic stays had a pre-onset alert. Never-positive stays had {report.patient_level.non_septic_flagged_hours_per_24h} flagged hours per 24 recorded hours. Independent clinical performance remains unknown.</p>
  </section>
}
