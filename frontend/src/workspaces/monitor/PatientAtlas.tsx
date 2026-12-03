import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { VITALS, type Timeline, type Vital } from '../../api/types'
import { TimeChart } from '../../charts/TimeChart'
import { NAMES, UNITS, num, pct } from '../../lib/format'
import { lastRecorded } from './timeline'
import {useApp} from '../../state/context'
import './patient-atlas.css'

const Mesh = lazy(() => import('./AnatomyMesh'))
// Schematic channel locations and fixed callout anchors in front-view atlas coordinates.
const markers: Record<Vital, [number,number,number,number,number]> = {
  HR: [7,68,15,282,57], Resp: [-10,73,15,63,86], Temp: [6,24,12,63,37],
  O2Sat: [52,139,2,282,171], SBP: [-33,80,6,63,119], MAP: [36,85,6,282,105],
}

function FlatBody() {
  return <g fill="#b5a8bf" stroke="#78918f" strokeWidth="1" transform="translate(175 16)">
    <ellipse cx="0" cy="24" rx="13" ry="18"/>
    <path d="M-8 39L-8 46L-27 53Q-31 54 -34 66L-50 121L-55 141Q-53 148 -48 142L-40 124L-24 81L-19 102L-24 129L-19 181L-20 212L-20 250L-24 258L-11 258L-9 246L-10 207L-9 184L-1 147L1 147L9 184L10 207L9 246L11 258L24 258L20 250L20 212L19 181L24 129L19 102L24 81L40 124L48 142Q53 148 55 141L50 121L34 66Q31 54 27 53L8 46L8 39Z"/>
    <g stroke="none"><path fill="#45a99c" d="M-8 53q-11 1-13 27q0 8 12 4q6-2 5-14V58q0-7-4-5zm16 0q11 1 13 27q0 8-12 4q-6-2-5-14V58q0-7 4-5z"/>
      <path fill="#bc4b61" d="M0 68q3-5 8-1q7 4 0 17q-8-3-10-10q-1-4 2-6z"/></g>
    <g stroke="#f0d2b7" fill="none" strokeWidth="1.6"><path d="M0 86v43m-2-1-11 14-3 42m-1 8v51m19-115 11 14 3 42m1 8v51"/>
      {Array.from({length:6},(_,i)=><path key={i} d={`M-18 ${56+i*4}q5 4 14 4m8 0q9 0 14-4`}/>)}</g>
  </g>
}

function BodyPlate({selected,select,tl,i}:{selected:Vital;select:(v:Vital)=>void;tl:Timeline;i:number}){
  const [flat,setFlat]=useState(false),[unavailable,setUnavailable]=useState(false)
  const {cameras,saveCamera}=useApp()
  const [angle,setAngle]=useState(()=>cameras.current.body.angle),[zoom,setZoom]=useState(()=>cameras.current.body.zoom)
  useEffect(()=>{saveCamera('body',angle,zoom)},[angle,zoom,saveCamera])
  const [layer,setLayer]=useState('All layers'),[isolated,setIsolated]=useState(false)
  const orbitFrame = useRef(0)
  const stopOrbit = () => cancelAnimationFrame(orbitFrame.current)
  useEffect(() => () => cancelAnimationFrame(orbitFrame.current), [])
  function face(target:number) {
    stopOrbit()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setAngle(target); return }
    const start = performance.now()
    function advance(now:number) {
      const t = Math.min(1, (now-start)/260)
      setAngle(Math.round(target+(angle-target)*(1-t)**3))
      if (t<1) orbitFrame.current=requestAnimationFrame(advance)
    }
    orbitFrame.current=requestAnimationFrame(advance)
  }
  const fail=useCallback(()=>setUnavailable(true),[])
  const planar=flat||unavailable
  const picker=useRef<((x:number,y:number)=>Vital|null)|null>(null)
  const drag=useRef<{x:number;y:number;a:number;moved:boolean}|null>(null)
  const a=(planar?0:angle)*Math.PI/180,z=planar?1:zoom
  return <div className="patient-body-plate">
    <div className="atlas-caption"><span>Illustrative anatomical atlas</span><span>{planar?'Anterior · 2D':'Orbit · 3D'}</span></div>
    <div className="atlas-camera" onPointerDown={e=>{
      if(planar||e.target instanceof Element && e.target.closest('[data-pin]'))return
      stopOrbit()
      e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,a:angle,moved:false}
    }} onPointerMove={e=>{if(drag.current && Math.hypot(e.clientX-drag.current.x,e.clientY-drag.current.y)>4){drag.current.moved=true;setAngle(Math.round(((drag.current.a+(e.clientX-drag.current.x)*.8+540)%360)-180))}}}
    onPointerUp={e=>{if(drag.current&&!drag.current.moved){const v=picker.current?.(e.clientX,e.clientY);if(v&&(!isolated||v===selected))select(v)}drag.current=null}} onPointerCancel={()=>{drag.current=null}}>
      <svg className="atlas-guides" viewBox="0 0 350 298" aria-hidden="true"><ellipse cx="175" cy="278" rx="48" ry="7"/><path d="M175 9v273 M117 278h116"/><circle cx="175" cy="124" r="85" strokeDasharray="1 7"/></svg>
      {!planar && <Suspense fallback={null}><Mesh picker={picker} layer={layer} angle={angle} zoom={zoom} onUnavailable={fail}/></Suspense>}
      <svg viewBox="0 0 350 298" className="absolute inset-0 h-full w-full" role="group" aria-label="Illustrative anatomy measurement channels">
        {planar && <FlatBody/>}
        {VITALS.filter(v=>!isolated||v===selected).map(v=>{
          const [x,y,depth,tx,ty]=markers[v]
          const px=175+(x*Math.cos(a)+depth*Math.sin(a))*z,py=149+(y-133)*z
          const picked = v === selected
          const missing = tl.vitals[v][i] == null
          const left = tx < 175
          const alerts = tl.flags.filter(f => f.measurement === v && f.hour === tl.hours[i] && f.kind !== 'missing')
          const warning = alerts.length > 0
          const edge=left?tx+22:tx-22
          return <g key={v} data-pin={v} className="atlas-pin" data-picked={picked} data-warning={warning} role="button" tabIndex={0}
            aria-label={`Inspect ${NAMES[v]}, ${missing?'not recorded':num(tl.vitals[v][i],1)+' '+UNITS[v]}${warning?', '+alerts.map(f=>f.kind).join(', '):''}`}
            aria-pressed={picked} onClick={()=>select(v)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(v)}}}>
            <rect x={tx-29} y={ty-16} width="58" height="32" fill="transparent"/>
            <path key={picked && !missing ? tl.hours[i] : v} className={picked && !missing ? "atlas-observed-path" : undefined} pathLength="1" d={`M${px},${py} L${(px+edge)/2},${ty} H${edge}`} fill="none" stroke="currentColor" opacity={picked ? 0.95 : 0.57}/>
            <circle cx={px} cy={py} r="7" fill="transparent"/>
            <circle cx={px} cy={py} r={picked?4:2.7} fill={missing?'#10232d':'currentColor'} stroke="currentColor"/>
            {picked && <circle key={tl.hours[i]} cx={px} cy={py} r="8" className="atlas-active-ring" fill="none" stroke="currentColor"/>}
            <rect strokeDasharray={missing?'3 2':undefined} x={tx-23} y={ty-10} width="46" height="20" rx="5" className="pin-label" stroke="currentColor"/>
            <text x={tx} y={ty+.5} dominantBaseline="middle" textAnchor="middle" fill="currentColor" fontSize="10" fontWeight="650">{v}{warning?' !':''}</text>
          </g>
        })}
      </svg>
    </div>
    <div className="atlas-legend"><span>Heart</span><span>Lungs</span><span>Skeleton</span></div>
    <div className="atlas-controls">
      <button type="button" aria-pressed={isolated} onClick={()=>setIsolated(!isolated)}>Isolate {selected}</button>
      {!planar && <>
        <label>Layers <select value={layer} onChange={e=>setLayer(e.target.value)}>{['All layers','Internal','Shell'].map(l=><option key={l}>{l}</option>)}</select></label>
        <button onClick={()=>{face(selected==='O2Sat'?38:selected==='SBP'?-25:10);setZoom(1.12)}}>Focus {selected}</button>
        <label>Rotate <input type="range" aria-label="Rotate anatomy" min="-180" max="180" value={angle} onChange={e=>{stopOrbit();setAngle(Number(e.target.value))}}/></label>
        {([['Front',0],['Side',90],['Rear',180]] as const).map(([name,target])=><button key={name} type="button" aria-pressed={angle===target} onClick={()=>face(target)}>{name} view</button>)}
        <label>Zoom <input type="range" aria-label="Zoom anatomy" min=".80" max="1.12" step=".01" value={zoom} onChange={e=>setZoom(Number(e.target.value))}/></label>
      </>}
      {unavailable?<span>2D anatomical view</span>:<button type="button" onClick={()=>setFlat(!flat)}>{flat?'3D view':'2D view'}</button>}
    </div>
  </div>
}

export function PatientAtlas({tl,i,v,select}:{tl:Timeline;i:number;v:Vital;select:(v:Vital)=>void}){
  const {setHour,setPlaying}=useApp()
  const atlas=useRef<HTMLElement>(null)
  const [screenMessage,setScreenMessage]=useState('')
  const [reference,setReference]=useState(0)
  const refIndex=Math.min(reference,i),hour=tl.hours[i]
  const current=tl.vitals[v][i],earlier=tl.vitals[v][refIndex],last=lastRecorded(tl.vitals[v],tl.hours,i)
  const flags=tl.flags.filter(f=>f.measurement===v),now=flags.filter(f=>f.hour===hour)
  const precision=v==='Temp'?1:0
  return <section ref={atlas} className="surface genesis-atlas overflow-hidden" aria-labelledby="atlas-h">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
      <h2 id="atlas-h" className="t-heading">Patient signal atlas</h2>
      {document.fullscreenEnabled && <button className="syn-button" onClick={()=>{const task=document.fullscreenElement===atlas.current?document.exitFullscreen():atlas.current?.requestFullscreen();task?.catch(()=>setScreenMessage('Full screen unavailable in this browser.'))}}>Toggle atlas fullscreen</button>}
      {screenMessage && <small role="status">{screenMessage}</small>}
      <span className="t-small tabular">{tl.patient_ref} · Hour {hour}</span>
    </div>
    <div className="atlas-layout">
      <BodyPlate tl={tl} i={i} selected={v} select={select}/>
      <div className="atlas-detail min-w-0 px-4 py-4 sm:px-6">
        <div className="flex items-start justify-between gap-3">
          <div><label className="t-small block" htmlFor="atlas-vital">Inspect channel</label>
            <select id="atlas-vital" className="rounded border border-line bg-surface px-2 py-1 font-semibold" value={v} onChange={e=>select(e.target.value as Vital)}>
              {VITALS.map(m=><option key={m} value={m}>{NAMES[m]}</option>)}
            </select></div>
          <div className="text-right"><span className="t-small block">Model risk</span><strong className="tabular">{pct(tl.risk[i])}</strong></div>
        </div>
        <p className="mt-3 text-3xl font-semibold tracking-tight tabular">{current==null?'No reading':num(current,precision)} {current!=null && <span className="text-base font-normal text-ink-muted">{UNITS[v]}</span>}</p>
        <p className="t-small">{current!=null?`Recorded at hour ${hour}`:last?`Last recorded ${num(last.v,precision)} ${UNITS[v]} at hour ${hour-last.age}`:'No earlier observation'} · {now.length?now.map(f=>f.kind).join(', '):'No integrity flag'}</p>
        <TimeChart title={`${NAMES[v]} selected channel history`} hours={tl.hours} lines={[{key:v,label:NAMES[v],values:tl.vitals[v],color:'var(--teal-mark)'}]}
          height={135} compact cursor={hour} revealTo={hour} flags={flags} yFormat={x=>x.toFixed(precision)}/>
        <label className="syn-time">Patient hour {hour}<input type="range" aria-label="Atlas patient hour" min={0} max={tl.hours.length-1} value={i} onChange={e=>{setPlaying(false);setHour(tl.hours[Number(e.target.value)])}}/></label>
        <div className="channel-board" aria-label="Recorded vital signs">{VITALS.map(m=><button key={m} type="button" aria-pressed={m===v} onClick={()=>select(m)}>
          <small>{NAMES[m]}</small><strong>{tl.vitals[m][i]==null?'No reading':num(tl.vitals[m][i],m==='Temp'?1:0)} <em>{tl.vitals[m][i]!=null && UNITS[m]}</em></strong></button>)}</div>
        <label className="t-small mt-2 flex flex-wrap items-center gap-2 border-t border-line pt-3">Compare with hour
          <select className="rounded border border-line bg-surface px-2 py-1 text-ink" value={refIndex} onChange={e=>setReference(Number(e.target.value))}>
            {tl.hours.slice(0,i+1).map((h,j)=><option key={h} value={j}>{h}</option>)}
          </select>
          <span>{earlier==null?'No reference reading':`${num(earlier,precision)} ${UNITS[v]}`}
            {earlier!=null && current!=null && ` · Change ${current>=earlier?'+':''}${num(current-earlier,precision)} ${UNITS[v]}`}</span>
        </label>
      </div>
    </div>
    <p className="t-small border-t border-line px-5 py-2">Pick the heart, lungs or a measurement site to inspect a channel. Illustrative anatomy. Dashed tags mark missing readings. An exclamation mark indicates an integrity warning. The figure is independent of patient anatomy and physiology.</p>
  </section>
}
