import { useEffect, useRef, useState } from 'react'
import {snapshot} from '../../state/investigation'
import {PinBoard} from './PinBoard'
import { api } from '../../api/client'
import type { Perturbation, Scenario, StabilityReport, Timeline, Vital } from '../../api/types'
import { TimeChart } from '../../charts/TimeChart'
import { Button, LoadError, Segmented } from '../../components/ui/kit'
import { NAMES, num, pct, UNITS } from '../../lib/format'
import { useApp } from '../../state/context'
import { errorOf, type Load } from '../../state/load'
import { ScenarioMatrix, SpatialPlot } from './RiskPlot'
import { crossing, faultLabel } from './scenarioView'

type Frame = { scenarios: Scenario[]; report: StabilityReport }
type View = 'spatial'|'matrix'
let defaultView: View | undefined
function preferredView(): View {
  if (!defaultView) {
    // The vector projection itself needs no GPU. Prefer the numeric matrix on machines
    // without graphics acceleration. Probe once and release the disposable context.
    try {
      const canvas=document.createElement('canvas')
      const gl=canvas.getContext('webgl2')
      defaultView=gl ? 'spatial' : 'matrix'
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch { defaultView='matrix' }
  }
  return defaultView
}

function MeasurementComparison({tl, hour, scenario, paused, panel}: {tl: Timeline; hour: number; scenario: Scenario; paused: boolean; panel:StabilityReport}) {
  const {pins,pin,setLatest}=useApp()
  const [attempt,retryComparison]=useState(0)
  const [pinState,setPinState]=useState('')
  const request=useRef<AbortController|null>(null)
  useEffect(()=>()=>request.current?.abort(),[])
  const same=pins.filter(p=>p.model===tl.model_id&&p.patient===tl.patient_ref&&p.hour===hour)
  const [load,setLoad] = useState<Load<Perturbation>>({state:'loading'})
  useEffect(()=>{
    if (paused) return
    const controller = new AbortController()
    const {measurement,kind,params} = scenario
    api.perturb(tl.model_id, tl.patient_ref, hour, {measurement,kind,params}, controller.signal).then(data=>{
      if (controller.signal.aborted) return
      if (data.scenario_id !== scenario.id || data.patient_ref !== tl.patient_ref || data.hour !== hour || data.model_id !== tl.model_id) throw Error('Measurement comparison context changed')
      setLatest(snapshot(data,panel,faultLabel(scenario)+' · '+scenario.rationale))
      setLoad({state:'ready',data})
    }).catch(e=>{if(!controller.signal.aborted)setLoad(errorOf(e))})
    return ()=>controller.abort()
  },[tl.model_id,tl.patient_ref,hour,scenario,paused,panel,setLatest,attempt])
  if (load.state !== 'ready') return <p className="t-small">{load.state === 'loading' ? 'Loading measurement comparison…' : 'Measurement comparison unavailable.'}{load.state==='error' && <Button onClick={()=>{setLoad({state:'loading'});retryComparison(n=>n+1)}}>Retry measurements</Button>}</p>
  const data = load.data
  async function pinResult(){
    request.current?.abort()
    const controller=new AbortController();request.current=controller;setPinState('Scoring single fault…')
    try{
      const {measurement,kind,params}=scenario
      const report=await api.stability(tl.model_id,tl.patient_ref,hour,[{measurement,kind,params}],controller.signal)
      if(controller.signal.aborted)return
      if(report.model_id!==tl.model_id||report.patient_ref!==tl.patient_ref||report.hour!==hour||!Object.hasOwn(report.scenario_risks,scenario.id))throw Error('Scenario identity mismatch')
      const item=snapshot(data,report,faultLabel(scenario)+' · '+scenario.rationale)
      pin(item);setLatest(item);setPinState('')
    }catch{if(!controller.signal.aborted)setPinState('Could not score this pin. Retry.')}
  }
  const row = data.hours.indexOf(hour)
  const changed = data.hours.reduce((last, h, i) =>
    h >= scenario.params.start_hour && h <= hour && data.baseline_values[i] !== data.perturbed_values[i] ? i : last, -1)
  return <div className="vx-pair t-small"><b>{scenario.measurement} at hour {hour}</b> ({UNITS[scenario.measurement]})
    <div>Recorded {num(data.baseline_values[row],2)} · Perturbed {num(data.perturbed_values[row],2)}</div>
    {changed >= 0 && changed !== row && <div>Last change at hour {data.hours[changed]}: {num(data.baseline_values[changed],2)} → {num(data.perturbed_values[changed],2)} {UNITS[scenario.measurement]}.</div>}
    <Button onClick={pinResult} disabled={paused||same.length>=3||same.some(p=>p.id===scenario.id)||pinState==='Scoring single fault…'}>Pin scenario</Button>
    {pinState && <small role="status">{pinState}</small>}
  </div>
}

export default function RiskUniverse({ tl, paused = false }: { tl: Timeline; paused?: boolean }) {
  const {hour,setHour,measurement,setMeasurement,family,setFamily,cameras,saveCamera,playing:play,setPlaying:setPlay,speed,setSpeed}=useApp()
  const [angle,setAngle]=useState(()=>cameras.current.risk.angle),[zoom,setZoom]=useState(()=>cameras.current.risk.zoom)
  useEffect(()=>{saveCamera('risk',angle,zoom)},[angle,zoom,saveCamera])
  const universe=useRef<HTMLElement>(null)
  const [expanded,setExpanded]=useState(false)
  const [viewError,setViewError]=useState('')
  useEffect(()=>{
    const changed=()=>setExpanded(document.fullscreenElement===universe.current)
    document.addEventListener('fullscreenchange',changed)
    return ()=>document.removeEventListener('fullscreenchange',changed)
  },[])
  async function toggleScreen(){
    try{
      if(expanded)await document.exitFullscreen()
      else await universe.current?.requestFullscreen()
      setViewError('')
    }catch{setViewError('This browser could not enter full screen. The plot remains interactive.')}
  }
  const [view,setView]=useState<View>(preferredView)
  const [retry,setRetry]=useState(0)
  const [response,setResponse]=useState<{ hour:number; load:Load<Frame> }|null>(null)
  const cache=useRef(new Map<number, Frame>())
  const [filter,setFilter]=useState(false)
  const choice={measurement,fault:family}
  const setChoice=(next:{measurement:string;fault:string})=>{setMeasurement(next.measurement as Vital);setFamily(next.fault)}
  const [hover,setHover]=useState<number|null>(null)
  const index=tl.hours.indexOf(hour)
  const load = response?.hour===hour ? response.load : null
  const frame=load?.state==='ready' ? load.data : null

  useEffect(()=>{
    if(paused)return
    const hit=cache.current.get(hour)
    if(hit){ setResponse({hour,load:{state:'ready',data:hit}}); return }
    const controller=new AbortController()
    setResponse({hour,load:{state:'loading'}})
    // Scrubbing only dispatches the last selected hour after input settles.
    const delay=setTimeout(async()=>{
      try{
        const panel=await api.scenarios(hour,controller.signal)
        if(controller.signal.aborted)return
        const scenarios=panel.scenarios.map(({measurement,kind,params})=>({measurement,kind,params}))
        const report=await api.stability(tl.model_id,tl.patient_ref,hour,scenarios,controller.signal)
        if(controller.signal.aborted)return
        if(report.hour!==hour || report.patient_ref!==tl.patient_ref || report.model_id!==tl.model_id || panel.hour!==hour)throw Error('Response context changed')
        const data={scenarios:panel.scenarios,report}
        const entries=cache.current
        entries.set(hour,data)
        if(entries.size>8)entries.delete(entries.keys().next().value!)
        setResponse({hour,load:{state:'ready',data}})
      }catch(e){
        if(!controller.signal.aborted){setPlay(false);setResponse({hour,load:errorOf(e)})}
      }
    },230)
    return ()=>{clearTimeout(delay);controller.abort()}
  },[tl.model_id,tl.patient_ref,hour,retry,paused,setPlay])
  useEffect(()=>{
    if(paused || !play || !frame || index<0)return
    if(index>=tl.hours.length-1)return
    // Progress only after the current frame has finished scoring.
    const timer=setTimeout(()=>{
      if(index+1===tl.hours.length-1)setPlay(false)
      setHour(tl.hours[index+1])
    },1300/Number(speed))
    return ()=>clearTimeout(timer)
  },[index,play,frame,speed,setHour,tl.hours,paused,setPlay])

  const s=frame?.scenarios.find(s=>s.measurement===choice.measurement && faultLabel(s)===choice.fault) ?? frame?.scenarios[0]
  const choose=(s:Scenario)=>setChoice({measurement:s.measurement,fault:faultLabel(s)})
  const report=frame?.report
  const value=report && s ? report.scenario_risks[s.id] ?? null : null
  const crosses=report ? crossing(value,report) : undefined
  const selected=s?.measurement as Vital|undefined
  const signal=selected && tl.vitals[selected]
  const inspectFlags=tl.flags.filter(f=>f.measurement===selected)
  return <section ref={universe} className="surface vx-universe" aria-label="Risk Stability Universe">
    <div className="vx-universe-head">
      {document.fullscreenEnabled && <Button className="vx-full" onClick={toggleScreen}>{expanded?'Exit landscape fullscreen':'Fullscreen landscape'}</Button>}
      {viewError && <p role="status">{viewError}</p>}
      <div className="vx-cap">Risk Stability Universe · {tl.patient_ref} · {tl.source}</div>
      <h2>Sensor-failure landscape</h2>
      <p className="t-small">Each point is one independently simulated sensor fault. Height encodes the model's calibrated risk at hour {hour}. The vertical scale adjusts to each panel.</p>
    </div>
    <div className="vx-temporal">
      <div className="vx-controls">
        <Button pressed={play} label={play?'Pause landscape playback':'Play landscape through time'} onClick={()=>{
          if(!play && index===tl.hours.length-1)setHour(tl.hours[0])
          setPlay(!play)
        }}>{play?'Pause':'Play hours'}</Button>
        <label className="t-small">Speed <select aria-label="Landscape playback speed" className="rounded border border-line bg-surface px-2 py-1" value={speed} onChange={e=>setSpeed(e.target.value as typeof speed)}>{['1','2','4'].map(v=><option key={v} value={v}>{v}×</option>)}</select></label>
        <label className="flex min-w-0 flex-1 items-center gap-2"><span className="t-small whitespace-nowrap">Hour {hour}</span><input type="range" min={0} max={Math.max(0,tl.hours.length-1)} value={Math.max(0,index)} aria-label="Landscape hour" aria-valuetext={`ICU hour ${hour}`} onChange={e=>{setPlay(false);setHour(tl.hours[Number(e.target.value)])}} /></label>
      </div>
    </div>
    {!frame && load?.state!=='error' && <div className="vx-space min-h-72" role="status"><p className="t-label">Calculating the scenario panel for hour {hour}…</p></div>}
    {load?.state==='error' && <LoadError {...load} onRetry={()=>setRetry(n=>n+1)} />}
    {frame && report && s && <><div className="vx-universe-layout">
      <div className="vx-space">
        <Segmented label="Landscape view" value={view} onChange={setView} options={[{value:'spatial',label:'3D landscape'},{value:'matrix',label:'2D matrix'}]}/>
        <label className="syn-filter"><input type="checkbox" checked={filter} onChange={e=>setFilter(e.target.checked)}/> Only show {family} faults</label>
        {view==='spatial' ? <SpatialPlot angle={angle} setAngle={setAngle} zoom={zoom} setZoom={setZoom} visibleFamily={filter?family:undefined} scenarios={frame.scenarios} report={report} selected={s} choose={choose} /> :
          <ScenarioMatrix visibleFamily={filter?family:undefined} scenarios={frame.scenarios} report={report} selected={s} choose={choose}/>}
        <div className="vx-plot-legend"><span><b>◆</b> Original</span><span><b className="text-alert">┄</b> Threshold {pct(report.threshold,3)}</span><span><b className="text-amber-ink">↕</b> Crosses threshold</span></div>
        {view==='spatial' && <p className="t-small">Drag to orbit. Select a point, or use the scenario selectors.</p>}
      </div>
      <aside className="vx-universe-detail">
        <div className="vx-cap">Scenario inspection</div>
        <label className="t-small mt-2 block">Measurement <select className="mt-1 block w-full rounded border border-line bg-surface p-2 text-ink" value={s.measurement} onChange={e=>setChoice({...choice,measurement:e.target.value})}>{[...new Set(frame.scenarios.map(s=>s.measurement))].map(v=><option key={v} value={v}>{NAMES[v] ?? v}</option>)}</select></label>
        <label className="t-small mt-2 block">Fault <select className="mt-1 block w-full rounded border border-line bg-surface p-2 text-ink" value={faultLabel(s)} onChange={e=>setChoice({...choice,fault:e.target.value})}>{[...new Set(frame.scenarios.map(faultLabel))].map(v=><option key={v}>{v}</option>)}</select></label>
        <dl className="vx-stats"><div><dt>Scenario risk</dt><dd>{pct(value,3)}</dd></div><div><dt>Original risk</dt><dd>{pct(report.baseline_risk,3)}</dd></div></dl>
        <MeasurementComparison key={hour+':'+s.id} tl={tl} hour={hour} scenario={s} paused={paused} panel={report}/>
        <p className="t-small">{s.rationale}.</p>
        <p className="t-small mt-2">{crosses==null ? 'Threshold comparison unavailable at reported precision.' : crosses ? 'This fault changes the alert decision.' : 'The alert decision holds for this fault.'}</p>
        <hr className="my-3 border-line"/>
        <dl className="vx-stats"><div><dt>Empirical range</dt><dd>{pct(report.empirical_range[0])} – {pct(report.empirical_range[1])}</dd></div></dl>
        <p className="t-small">Largest shift for {s.measurement}: {pct(report.measurement_ranking.find(([m])=>m===s.measurement)?.[1],3)} points.</p>
        <p className="vx-verdict">{report.verdict.replaceAll('_',' ')}</p>
      </aside>
    </div>
    <PinBoard tl={tl} hour={hour}/>
    <div className="vx-temporal">
      <h3 className="font-semibold">Patient history at hour {hour}</h3>
      <TimeChart title="Recorded risk" compact height={110} hours={tl.hours} cursor={hour} revealTo={hour} hoverHour={hover} onHoverHour={setHover} lines={[{key:'risk',label:'Original risk',values:tl.risk,color:'var(--teal-mark)'}]} threshold={{value:report.threshold,label:'Threshold'}} yFormat={v=>pct(v,1)} />
      {signal && selected && <TimeChart title={`${NAMES[selected]} · ${UNITS[selected]}`} compact height={105} hours={tl.hours} cursor={hour} revealTo={hour} hoverHour={hover} onHoverHour={setHover} flags={inspectFlags} lines={[{key:selected,label:NAMES[selected],values:signal,color:'var(--ink-muted)'}]}/>}
    </div></>}
  </section>
}
