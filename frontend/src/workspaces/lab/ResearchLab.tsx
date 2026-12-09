import { useState } from 'react'
import { researchPost } from '../../api/client'
import type { Timeline } from '../../api/types'
import { pct } from '../../lib/format'
import { useLoad } from '../../state/load'
import { Button } from '../../components/ui/kit'

const limits = { Temp: 5, O2Sat: 20, HR: 30, SBP: 50, MAP: 50, Resp: 20 }
const units = { Temp: '°C', O2Sat: 'percentage points', HR: 'bpm', SBP: 'mmHg', MAP: 'mmHg', Resp: 'breaths/min' }
type Channel = keyof typeof limits
type Args = {model_id: string; patient_ref: string; hour: number}
type Flip = {result:string; delta:number|null; unit:string; baseline:number; resulting_prediction:number|null;
  evaluations:number; max_gap:number; runtime_ms:number; affected_hours:number[]; limitation:string; threshold:number}
type Panel = {baseline:number; threshold:number; scenarios:{name:string; risk:number; crossed:boolean; provenance:string}[]}

function Physical({args}:{args:Args}){
  const [load,retry] = useLoad(signal=>researchPost<Panel>('lab/physical',args,signal))
  if(load.state==='loading')return <p role="status">Scoring 34 interventions…</p>
  if(load.state==='error')return <p role="alert">{load.message} <Button onClick={retry}>Retry panel</Button></p>
  const {baseline,threshold,scenarios} = load.data
  return <><p>Original {pct(baseline,3)} · Threshold {pct(threshold,3)} · Six-hour trailing window</p>
    <div className="overflow-x-auto"><table><caption>Physical-unit interventions on observed measurements</caption>
      <thead><tr><th>Intervention</th><th>Risk</th><th>Alert changed</th><th>Assumption</th></tr></thead>
      <tbody>{scenarios.map(s=><tr key={s.name}><th scope="row">{s.name}</th><td>{pct(s.risk,3)}</td>
        <td>{s.crossed?'Yes':'No'}</td><td>{s.provenance}</td></tr>)}</tbody></table></div></>
}

function FlipResult({args}:{args:Args & {channel:Channel;radius:number;window:number;budget:number}}){
  const [load,retry] = useLoad(signal=>researchPost<Flip>('lab/flip',args,signal))
  if(load.state==='loading')return <p role="status">Evaluating the frozen model in both directions…</p>
  if(load.state==='error')return <p role="alert">{load.message} <Button onClick={retry}>Retry search</Button></p>
  const f=load.data
  return <div role="status"><h3>{f.result}</h3><p>{args.channel} at hour {args.hour} · Tested ±{args.radius} {f.unit} over {args.window} hours.</p>
    <p>Original {pct(f.baseline,3)} · Threshold {pct(f.threshold,3)}{f.delta!==null && <> · Altered {pct(f.resulting_prediction,3)} at {f.delta.toPrecision(5)} {f.unit}</>}</p>
    <p>{f.evaluations} model evaluations in {f.runtime_ms.toFixed(1)} ms · Largest untested gap {f.max_gap.toPrecision(3)} {f.unit}.</p>
    <p>Affected observation hours {f.affected_hours.join(', ')}. {f.limitation}</p></div>
}

export function ResearchLab({tl,hour}:{tl:Timeline;hour:number}){
  const args = {model_id:tl.model_id,patient_ref:tl.patient_ref,hour}
  const [mode,setMode]=useState('flip')
  const [channel,setChannel]=useState<Channel>('Temp')
  const [radius,setRadius]=useState('0.5')
  const [windowHours,setWindow]=useState('6')
  const [budget,setBudget]=useState('33')
  const [request,setRequest]=useState<(Args & {channel:Channel;radius:number;window:number;budget:number})|null>(null)
  return <section className="research-plate space-y-4"><h2>Measurement sensitivity</h2>
    <label>Experiment <select aria-label="Experiment" value={mode} onChange={e=>setMode(e.target.value)}>
      <option value="flip">Bounded flip search</option><option value="panel">Physical-unit panel v1</option></select></label>
    {mode==='panel'?<Physical args={args}/>:<>
    <p>Add a fixed offset to recorded values. The legacy stress panel also tests proportional changes. Missing readings stay missing.</p>
    <form className="flex flex-wrap items-end gap-3" onSubmit={e=>{e.preventDefault();setRequest({...args,channel,radius:Number(radius),window:Number(windowHours),budget:Number(budget)})}}>
      <label>Channel <select value={channel} onChange={e=>{setChannel(e.target.value as Channel);setRadius('0.5');setRequest(null)}}>
        {Object.keys(limits).map(c=><option key={c}>{c}</option>)}</select></label>
      <label>Search radius ({units[channel]}) <input type="number" required min=".001" step="any" max={limits[channel]} value={radius} onChange={e=>{setRadius(e.target.value);setRequest(null)}}/></label>
      <label>Window (hours) <input type="number" required min="1" max="48" value={windowHours} onChange={e=>{setWindow(e.target.value);setRequest(null)}}/></label>
      <label>Model budget <input type="number" required min="5" max="65" value={budget} onChange={e=>{setBudget(e.target.value);setRequest(null)}}/></label>
      <button type="submit" className="font-semibold underline">Search for alert flip</button></form>
    {request && <FlipResult key={JSON.stringify(request)} args={request}/>}</>}
    <p className="t-small">Units follow the PhysioNet 2019 dictionary. Device-specific tolerances are unavailable. <a href="https://physionet.org/content/challenge-2019/1.0.0/">Measurement definitions</a></p></section>
}
