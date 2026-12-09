import { lazy, Suspense, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import calibrationAudit from '../evidence/calibration-audit.json'
import {hosted} from '../../api/judgeAccess'
import { api } from '../../api/client'
import type { EvidenceSummary, Timeline, Vital } from '../../api/types'
import { TimeChart } from '../../charts/TimeChart'
import { Button, LoadError, Notice } from '../../components/ui/kit'
import { activeOf } from '../../lib/evidence'
import { fixed, NAMES, pct } from '../../lib/format'
import { useApp } from '../../state/context'
import { useLoad, type Load, type Route } from '../../state/load'
import { Pipeline } from '../core/Pipeline'
import {HeldoutResults} from '../evidence/HeldoutResults'
import { StudyFigures } from '../evidence/StudyFigures'
import { PatientAtlas } from '../monitor/PatientAtlas'
import { PrismCore } from '../../components/ui/PrismCore'
import { IntegrityMatrix } from '../guard/GuardWorkspace'
import './judge.css'

const Lab = lazy(() => import('../lab/LabWorkspace').then(module => ({ default: module.LabWorkspace })))
const STAGES: { title: string; workspace: Route; cue: string }[] = [
  {title:'Can the measurement change the alert?',workspace:'overview',cue:'Start with the operating threshold. A small change around it can reverse the model’s alert decision.'},
  {title:'Inside the prediction pipeline',workspace:'core',cue:'Select an operation to follow the recorded history from causal features to a calibrated prediction.'},
  {title:'Explore the recorded body',workspace:'monitor',cue:'Rotate the illustrative anatomy. Select a channel to inspect its recorded value and measurement history.'},
  {title:hosted?'Replay a synthetic stay':'Replay a calibration stay',workspace:'monitor',cue:'Move the hour control. The curve reveals only estimates available through the selected hour.'},
  {title:'Inspect signal integrity',workspace:'guard',cue:'Step to a flagged hour. Read the observed pattern before offering an explanation.'},
  {title:'Change one sensor reading',workspace:'lab',cue:'Run the temperature under-read on a copy of SYN-002. Compare both returned estimates with the same operating threshold.'},
  {title:'Explore the risk landscape',workspace:'lab',cue:'Inspect one of the controlled faults, then move to another hour to compare the model’s sensitivity.'},
  {title:'What the evidence supports',workspace:'evidence',cue:'Compare the development metrics. Point out the limits of calibration and simulated faults.'},
  {title:'What would justify a clinical study?',workspace:'evidence',cue:'Close with the open research questions: generalization, verification burden and uncertainty.'},
]

function Loading({ children }: { children: string }) {
  return <p className="surface p-6" role="status">{children}</p>
}

function Reading<T>({ load, retry, children }: { load: Load<T>; retry: () => void; children: (data:T) => React.ReactNode }) {
  if (load.state==='error') return <LoadError message={load.message} status={load.status} onRetry={retry}/>
  if (load.state==='loading') return <Loading>Loading research data…</Loading>
  return <>{children(load.data)}</>
}

function HistoricalReplay({ patientRef, model, integrity, index, setIndex }: {
  patientRef:string; model:string; integrity:boolean; index:number; setIndex:(v:number)=>void
}) {
  const [timeline,retry] = useLoad(()=>api.timeline(model,patientRef),[model,patientRef])
  return <Reading load={timeline} retry={retry}>{tl=><ReplayChart tl={tl} index={index} setIndex={setIndex} integrity={integrity}/>}</Reading>
}

function ReplayChart({ tl, index, setIndex, integrity }: {tl:Timeline;index:number;setIndex:(v:number)=>void;integrity:boolean}) {
  const [channel,setChannel]=useState<Vital>('Temp')
  const i=Math.min(index,tl.hours.length-1)
  const hour=tl.hours[i]
  if (hour==null) return <Notice tone="amber">This case has no recorded hours.</Notice>
  const flags=tl.flags.filter(f=>f.hour===hour && f.origin==='observed')
  const next=tl.flags.find(f=>f.hour>hour && f.origin==='observed')
  return <section className="judge-replay">
    <header><div><p className="research-label">{tl.source==='synthetic'?'Synthetic replay':'Calibration replay'}</p><b>{tl.patient_ref}</b></div><div><p className="research-label">Risk at hour {hour}</p><b>{pct(tl.risk[i])}</b></div></header>
    {integrity ? <IntegrityMatrix tl={tl} hour={hour} channel={channel} onChannel={setChannel} onHour={h=>setIndex(tl.hours.indexOf(h))}/> : <TimeChart title="Recorded calibrated risk through the selected hour" hours={tl.hours} lines={[{key:'risk',label:'Risk',values:tl.risk,color:'var(--teal-mark)'}]} revealTo={hour} cursor={hour} threshold={{value:tl.policy.threshold,label:'Alert threshold'}} height={205} yFormat={v=>pct(v,1)} />}
    <label className="judge-hour">Hour {hour}<input aria-label="Judge replay hour" type="range" min={0} max={tl.hours.length-1} value={i} onChange={e=>setIndex(Number(e.target.value))}/><span>{tl.hours.at(-1)} h</span></label>
    {integrity && <div className="mt-3"><div className="flex items-center justify-between gap-2"><h3 className="font-semibold">Observed flags at hour {hour}</h3>{next && <Button onClick={()=>setIndex(tl.hours.indexOf(next.hour))}>Next flagged hour</Button>}</div>
      {flags.length ? <ul className="mt-2 divide-y divide-line">{flags.map((f,n)=><li className="py-1.5" key={n}><strong>{NAMES[f.measurement] ?? f.measurement} · {f.kind}</strong><span className="t-small block">{f.detail}</span></li>)}</ul> : <p className="t-small">No observed flags at this hour.</p>}</div>}
  </section>
}

function Opening({ ev }: {ev:EvidenceSummary}) {
  const active=activeOf(ev)
  return <div className="judge-opening">
    <div><p className="research-label">Experimental alert threshold</p><strong>{pct(active?.policy?.threshold,3)}</strong><p className="t-small break-all">{active?.model_id ?? 'Model unavailable'}</p></div>
    <div><PrismCore phase="ready" status={active?.model_id ?? "No active model"}/><h3>Would the decision hold?</h3><p>One copy of a stay keeps its recorded measurements. A second copy receives a controlled sensor fault. The same calibrated model scores both.</p><p className="t-small mt-3">Research prototype · Clinical benefit remains unmeasured.</p></div>
  </div>
}

function Closing({ev}:{ev:EvidenceSummary}) {
  const model=activeOf(ev)
  return <div className="judge-opening"><div><div className="judge-signoff">VITAL-X <i>PRISM</i></div><p className="research-label">Held-out evaluation</p><h3>{ev.test_evaluation==='pending'?'Pending':'Reported'}</h3><p>Inspect the recorded outcomes on the independent patient partition.</p></div>
    <div><h3>What needs measuring</h3><ul className="list-disc space-y-2 pl-5"><li>How well scores transfer to another hospital.</li><li>How long each review takes in practice.</li><li>Whether review changes care or patient outcomes.</li></ul>
    {model?.policy && <p className="t-small mt-4">Frozen alert threshold {pct(model.policy.threshold,3)} · Instability margin {pct(model.policy.instability_delta,3)}</p>}</div></div>
}

export default function JudgeExperience({onClose}:{onClose:()=>void}) {
  const app=useApp()
  const [stage,setStage]=useState(0)
  const [paused,setPaused]=useState(false)
  const [replayIndex,setReplayIndex]=useState(1)
  const [fullError,setFullError]=useState('')
  const [fullscreen,setFullscreen]=useState(false)
  const [evidence,reloadEvidence]=useLoad(api.evidence)
  const {measurement:channel,setMeasurement:setChannel}=app
  const dialog=useRef<HTMLDialogElement>(null)
  const scene=useRef<HTMLDivElement>(null)
  const pauseButton=useRef<HTMLButtonElement>(null)
  const pausePosition=useRef<{scroll:number; focus:HTMLElement|null}|null>(null)
  const didFullscreen=useRef(false)
  const current=STAGES[stage]
  const historical=app.patients.state==='ready'?(hosted ? app.patients.data.synthetic.find(p=>p.patient_ref==='SYN-002') : app.patients.data.historical[0] ?? app.patients.data.synthetic.find(p=>p.patient_ref==='SYN-002')):undefined
  useEffect(()=>{
    const element=dialog.current
    const focused=document.activeElement
    element?.showModal()
    const update=()=>setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange',update)
    return ()=>{
      document.removeEventListener('fullscreenchange',update)
      element?.close()
      if(didFullscreen.current && document.fullscreenElement) void document.exitFullscreen().catch(()=>{})
      if(focused instanceof HTMLElement && focused.isConnected) focused.focus()
    }
  },[])
  useEffect(()=>{scene.current?.scrollTo(0,0)},[stage])
  useLayoutEffect(()=>{
    if(paused || !pausePosition.current)return
    pausePosition.current.focus?.focus({preventScroll:true})
    if(scene.current)scene.current.scrollTop=pausePosition.current.scroll
    pausePosition.current=null
  },[paused])
  const togglePause=()=>{
    if(!paused){
      const active=document.activeElement
      pausePosition.current={scroll:scene.current?.scrollTop ?? 0,focus:active instanceof HTMLElement && dialog.current?.contains(active) ? active : pauseButton.current}
      pauseButton.current?.focus({preventScroll:true})
    }
    setPaused(!paused)
  }
  const advance=(by:number)=>setStage(s=>Math.max(0,Math.min(STAGES.length-1,s+by)))
  const retry=()=>{app.reloadAll();reloadEvidence()}
  const openWorkspace=()=>{
    if((stage===3 || stage===4) && historical) app.select(historical.patient_ref)
    if(stage===5){window.location.hash='/lab/signature';window.scrollTo(0,0)}
    else app.go(current.workspace)
    onClose()
  }
  const toggleFullscreen=async()=>{
    try {
      if(document.fullscreenElement) await document.exitFullscreen()
      else {await document.documentElement.requestFullscreen();didFullscreen.current=true}
      setFullError('')
    } catch {setFullError('Browser fullscreen is unavailable. The presentation still fills this window.')}
  }
  const handleShortcut=useEffectEvent((e:KeyboardEvent)=>{
    if(e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLTextAreaElement || (e.target instanceof HTMLInputElement && e.target.type!=='range') || (e.target instanceof Element && e.target.closest('[contenteditable="true"]'))) return
    if(e.key==='p' || e.key==='P'){e.preventDefault();if(!e.repeat)togglePause();return}
    if(e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || (e.target instanceof Element && e.target.closest('[role="radiogroup"],[role="slider"]'))) return
    if(!paused && ['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();advance(e.key==='ArrowRight'?1:-1)}
  })
  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>handleShortcut(e)
    document.addEventListener('keydown',onKey)
    return ()=>document.removeEventListener('keydown',onKey)
  },[])
  return <dialog className="judge-dialog" ref={dialog} aria-label="Judge experience" onCancel={e=>{e.preventDefault();onClose()}}>
    <header className="judge-bar"><div><span className="judge-brand">VITAL-X <i>PRISM</i></span><span className="research-label">Judge experience</span></div>
      <div>{document.fullscreenEnabled && <button type="button" onClick={()=>void toggleFullscreen()}>{fullscreen?'Window':'Fullscreen'}</button>}
        <button type="button" ref={pauseButton} aria-pressed={paused} onClick={togglePause}>{paused?'Resume':'Pause'}</button><button type="button" onClick={onClose}>Exit</button></div>
    </header>
    <div className="judge-scroll" ref={scene}>
      <div className="judge-content">
        <div className="judge-heading"><span className="judge-number">{String(stage+1).padStart(2,'0')}<small> / 09</small></span>
          <div><p className="research-label">{current.workspace} · guided presentation</p><h1>{stage===3 && historical?.source==='synthetic'?'Replay a synthetic stay':current.title}</h1></div></div>
        {fullError && <p role="status" className="t-small mb-3">{fullError}</p>}
        {paused && <section className="judge-paused"><h2>Presentation paused</h2><Button onClick={togglePause}>Resume this stage</Button></section>}
          <div className="judge-stage" data-workspace={STAGES[stage].workspace} key={stage} hidden={paused}>
          <p className="judge-cue">{current.cue}</p>
          {(app.connection==='offline' || app.model.state==='error') && <div className="mb-3 flex flex-wrap items-center gap-3" role="status"><span>{app.connection==='offline'?'API offline':'Model unavailable'}</span><Button onClick={retry}>Retry connection</Button></div>}
          {stage===0 && <Reading load={evidence} retry={reloadEvidence}>{ev=><Opening ev={ev}/>}</Reading>}
          {stage===1 && <Reading load={evidence} retry={reloadEvidence}>{ev=><Pipeline ev={ev}/>}</Reading>}
          {stage===2 && (app.timeline ? <Reading load={app.timeline} retry={app.reloadAll}>{tl=><PatientAtlas tl={tl} i={Math.max(0,tl.hours.indexOf(app.hour))} v={channel} select={setChannel}/>}</Reading> : <Loading>Opening the selected patient…</Loading>)}
          {(stage===3 || stage===4) && <Reading load={app.patients} retry={app.reloadAll}>{()=><Reading load={app.model} retry={app.reloadAll}>{m=>historical ?
            <HistoricalReplay key={m.model_id+historical.patient_ref} model={m.model_id} patientRef={historical.patient_ref} integrity={stage===4} index={replayIndex} setIndex={setReplayIndex}/> :
            <Notice tone="amber">This replay is unavailable. You can continue to the signature experiment.</Notice>}</Reading>}</Reading>}
          {(stage===5 || stage===6) && <Suspense fallback={<Loading>Opening the live laboratory…</Loading>}><Lab presentation={stage===5?'signature':'universe'} paused={paused}/></Suspense>}
          {stage===7 && <Reading load={evidence} retry={reloadEvidence}>{ev=><><HeldoutResults ev={ev}/><StudyFigures ev={ev}/><div className="mt-3"><Notice tone="info">Held-out evaluation: {ev.test_evaluation}. Development AUROC {fixed(activeOf(ev)?.development?.cv_mean.auroc)}. On the 24 calibration demonstration stays, {calibrationAudit.crossings} of {calibrationAudit.scenarios} fault decisions crossed threshold. The policy requested verification for {calibrationAudit.requests} stays, leaving one automatic decision. On the independent 200-stay panel, V1 requested review for 172 stays. No development candidate qualified for testing.</Notice></div></>}</Reading>}
          {stage===8 && <Reading load={evidence} retry={reloadEvidence}>{ev=><Closing ev={ev}/>}</Reading>}
          </div>
      </div></div>
    <footer className="judge-controls"><div><Button disabled={paused || stage===0} onClick={()=>advance(-1)}>Previous</Button>
      <Button variant="primary" disabled={paused} onClick={()=>stage===8?onClose():advance(1)}>{stage===8?'Finish':'Next stage'}</Button></div>
      <span className="judge-keys">← → stages · P pause · Esc exit</span><Button variant="quiet" onClick={openWorkspace}>Open {current.workspace}</Button>
    </footer>
  </dialog>
}
