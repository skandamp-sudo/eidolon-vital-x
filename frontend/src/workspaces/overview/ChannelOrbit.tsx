import type {Timeline} from '../../api/types'
import {useActivity} from '../../api/activity'
import {useApp} from '../../state/context'
import {NAMES,UNITS,num,pct} from '../../lib/format'
import {lastRecorded} from '../monitor/timeline'

export function ChannelOrbit({tl}:{tl:Timeline|null}){
  const {hour,measurement,go,latest}=useApp(),events=useActivity()
  const i=tl?.hours.indexOf(hour)??-1
  const last=tl && i>=0?lastRecorded(tl.vitals[measurement],tl.hours,i):null
  const flags=tl?.flags.filter(f=>f.hour===hour && f.measurement===measurement)
  return <section className="syn-hub" aria-label="Signal orbit inspector">
    <div><p className="instrument-label">Orbit inspection</p><strong>{tl?.patient_ref??'Patient unavailable'}</strong><p className="t-small">{tl?tl.source+' · ICU hour '+hour:'Waiting for a patient timeline'}</p></div>
    <div><h2>{NAMES[measurement]}</h2>{tl && i>=0?<><p>{tl.vitals[measurement][i]==null?'No reading at hour '+hour:num(tl.vitals[measurement][i],2)+' '+UNITS[measurement]+' at hour '+hour}</p>
    <small>{last?'Last observed '+num(last.v,2)+' '+UNITS[measurement]+' at hour '+(hour-last.age):'No earlier observation'} · {flags?.map(f=>f.kind).join(', ')||'No reported flag'} · {tl.source}</small></>:<p>Observation unavailable</p>}
    {tl && latest?.model===tl.model_id && latest.patient===tl.patient_ref && latest.hour===hour && latest.measurement===measurement && <p className="syn-result">{latest.transformation} · {pct(latest.baseline,3)} → {pct(latest.risk,3)} · {latest.scope} verdict: {latest.verdict.replaceAll('_',' ')}</p>}
    <div className="syn-links"><button onClick={()=>go('monitor')}>Inspect anatomy →</button><button onClick={()=>go('guard')}>Inspect integrity →</button></div></div>
    <div><p className="instrument-label">Research API activity</p>{events.slice(0,3).map(e=><div className="syn-log" key={e.id}><span>{e.operation}</span><span>{e.status}{e.status!=='Requested' && ' · '+e.ms+' ms'}</span></div>)}</div>
  </section>
}
