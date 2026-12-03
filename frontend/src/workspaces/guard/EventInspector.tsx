import {useState} from 'react'
import type {Timeline} from '../../api/types'
import {NAMES,num,UNITS} from '../../lib/format'
import {useApp} from '../../state/context'

export function EventInspector({tl}:{tl:Timeline}){
  const {measurement,setMeasurement,hour,setHour,setPlaying,go}=useApp()
  const [kind,setKind]=useState('all')
  const channel=tl.flags.filter(f=>f.measurement===measurement)
  const events=channel.filter(f=>kind==='all'||f.kind===kind)
  const selected=events.filter(f=>f.hour===hour),index=tl.hours.indexOf(hour)
  return <section className="surface syn-inspector"><div><p className="instrument-label">Recorded evidence</p><h2>Investigate an integrity event</h2>
    <label>Channel <select value={measurement} onChange={e=>setMeasurement(e.target.value as typeof measurement)}>{Object.keys(tl.vitals).filter(v=>v in NAMES).map(v=><option key={v} value={v}>{NAMES[v]}</option>)}</select></label>
    <label>Rule <select aria-label="Rule" value={kind} onChange={e=>setKind(e.target.value)}><option value="all">All categories</option>{[...new Set(tl.flags.map(f=>f.kind))].map(k=><option key={k}>{k}</option>)}</select></label>
    <label>Recorded event <select aria-label="Recorded event" value={selected.length?hour:''} onChange={e=>{if(e.target.value){setPlaying(false);setHour(Number(e.target.value))}}}><option value="">Select an event</option>{[...new Set(events.map(f=>f.hour))].map(h=><option key={h} value={h}>Hour {h} · {events.filter(f=>f.hour===h).map(f=>f.kind).join(', ')}</option>)}</select></label></div>
    <div><h3>{NAMES[measurement]} · hour {hour}</h3>{selected.length?selected.map(f=><p key={f.kind}><b>{f.kind}</b> · {f.detail}</p>):<p>No matching event at this hour.</p>}
    <p className="t-small">{tl.hours.slice(Math.max(0,index-2),index+1).map(h=>'H'+h+' '+num(tl.vitals[measurement][tl.hours.indexOf(h)],2)).join(' · ')} ({UNITS[measurement]})</p>
    <p className="t-small">Recorded patterns warrant inspection. Their cause requires independent evidence.</p><button className="syn-button" onClick={()=>go('monitor')}>Locate on anatomy</button></div></section>
}
