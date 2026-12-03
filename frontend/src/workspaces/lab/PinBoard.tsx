import {useApp} from '../../state/context'
import {NAMES,UNITS,num,pct} from '../../lib/format'
import type {Timeline} from '../../api/types'

export function PinBoard({tl,hour}:{tl:Timeline;hour:number}){
  const {pins,unpin}=useApp()
  const group=pins.filter(p=>p.model===tl.model_id&&p.patient===tl.patient_ref&&p.hour===hour)
  return <section className="syn-board"><div className="syn-board-head"><div><p className="vx-cap">Paired fault experiments</p>
    <h3>Compare pinned scenarios</h3></div><span>{group.length} / 3 · Hour {hour}</span></div>
    {group.length===0?<p className="t-small">Pin up to three scored faults for this patient, model and hour.</p>:<div className="syn-columns">{group.map(p=><article key={p.id}>
      <p className="vx-cap">{NAMES[p.measurement]??p.measurement}</p><h4>{p.transformation}</h4><p>H{hour} · {num(p.original,2)} → {num(p.altered,2)} {UNITS[p.measurement]}</p>
      {p.lastChange && <p>Last changed at H{p.lastChange.hour} · {num(p.lastChange.original,2)} → {num(p.lastChange.altered,2)} {UNITS[p.measurement]}</p>}
      <strong>{pct(p.baseline,3)} → {pct(p.risk,3)}</strong><p>{p.risk==null||p.baseline==null?'Difference unavailable':num((p.risk-p.baseline)*100,3)+' percentage points'}</p>
      <p>{p.risk==null||p.baseline==null?'Threshold comparison unavailable':p.crossed?'Crossed threshold':'No threshold crossing'} · {pct(p.threshold,3)}</p>
      <p>{p.verdict.replaceAll('_',' ')}</p><button className="syn-button" onClick={()=>unpin(p.id)}>Remove pin</button></article>)}</div>}</section>
}
