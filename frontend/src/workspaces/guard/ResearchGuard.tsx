import { researchPost } from '../../api/client'
import type {Timeline} from '../../api/types'
import {useLoad} from '../../state/load'
type Report={version:string;findings:{channel:string;hour:number;kind:string;severity:string;detail:string;source:string}[]}
export function ResearchGuard({tl,hour}:{tl:Timeline;hour:number}){
  const [load,retry]=useLoad(signal=>researchPost<Report>('guard/research',{model_id:tl.model_id,patient_ref:tl.patient_ref,hour},signal),[tl.model_id,tl.patient_ref,hour],150)
  return <section className="research-plate"><h2>Clinical and measurement concerns</h2>
    {load.state==='loading'?<p role="status">Assessing hour {hour}…</p>:load.state==='error'?<p role="alert">{load.message} <button onClick={retry}>Retry</button></p>:<>
    <p>{load.data.version} · Recorded hour {hour}. Shared-source MAP checks and device-specific rate limits require additional provenance.</p>
    {load.data.findings.length===0?<p>No configured concern at this hour.</p>:<ul>{load.data.findings.map((f,i)=><li key={i}>
      <strong>{f.channel} · {f.kind} · {f.severity}</strong> — {f.detail} {f.source.startsWith('https://')?<a href={f.source}>Rule source</a>:f.source}</li>)}</ul>}</>}
    <p className="t-small">Abnormal physiology can produce a genuine reading. These rules cannot establish sensor failure.</p></section>
}
