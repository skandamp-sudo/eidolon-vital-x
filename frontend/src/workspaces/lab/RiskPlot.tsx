import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react'
import { Button } from '../../components/ui/kit'
import type { Scenario, StabilityReport } from '../../api/types'
import { pct } from '../../lib/format'

import { crossing, faultLabel } from './scenarioView'

type Props = {
  visibleFamily?:string; scenarios: Scenario[]; report: StabilityReport; selected: Scenario; choose: (s: Scenario) => void
}
const FAMILY_INK: Record<string,string> = {Dropout:'var(--orchid-ink)', Stuck:'var(--peach-ink)', 'Under-read':'var(--turquoise-ink)', 'Over-read':'var(--rose-ink)', Drift:'var(--teal-mark)', Spike:'var(--coral-ink)'}
const INITIAL = -0.73
const FAULT_ABBREV: Record<string,string> = {Dropout:'Drop', Stuck:'Stuck','Under-read':'−15%','Over-read':'+15%',Drift:'Drift',Spike:'Spike'}

type Camera = {angle:number;zoom:number;setAngle:Dispatch<SetStateAction<number>>;setZoom:Dispatch<SetStateAction<number>>}
export function SpatialPlot({ scenarios, report, selected, choose, visibleFamily, angle, zoom, setAngle, setZoom }: Props & Camera) {
  const animation=useRef(0)
  useEffect(()=>()=>cancelAnimationFrame(animation.current),[])
  function orbit(target:number) {
    cancelAnimationFrame(animation.current)
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){setAngle(target);return}
    const start=performance.now()
    const distance=Math.atan2(Math.sin(target-angle),Math.cos(target-angle))
    function move(now:number){
      const t=Math.min(1,(now-start)/350)
      setAngle(angle+distance*(1-(1-t)**3))
      if(t<1)animation.current=requestAnimationFrame(move)
    }
    animation.current=requestAnimationFrame(move)
  }
  const drag = useRef<{ x:number; initial:number } | null>(null)
  const measures = [...new Set(scenarios.map(s=>s.measurement))]
  const faults = [...new Set(scenarios.map(faultLabel))]
  const max = Math.max(0.0001, report.threshold, report.baseline_risk ?? 0, ...Object.values(report.scenario_risks).map(v => v ?? 0))*1.13
  // Orthographic projection: independent categorical X/Y positions, continuous risk Z.
  function project(x:number, y:number, z:number) {
    const a = (x - (measures.length-1)/2) * 47
    const b = (y - (faults.length-1)/2) * 39
    const depth = a*Math.sin(angle)+b*Math.cos(angle)
    return {x: 300 + zoom*(a*Math.cos(angle)-b*Math.sin(angle)), y: 200 + zoom*(depth*.44-z/max*112), depth}
  }
  const pts = (coords: number[][]) => coords.map(([a,b,z]) => { const p=project(a,b,z);return p.x+','+p.y }).join(' ')
  const floor = [[-.4,-.4], [measures.length-.6,-.4],[measures.length-.6,faults.length-.6],[-.4,faults.length-.6]]
  const nodes = scenarios.map(s=>{
    const x=measures.indexOf(s.measurement),y=faults.indexOf(faultLabel(s))
    const v=report.scenario_risks[s.id] ?? null
    return {s,v,base:project(x,y,0),top:project(x,y,v ?? 0)}
  }).sort((a,b)=>a.base.depth-b.base.depth)
  const frontX=Math.sin(angle)>0 ? measures.length-.23 : -.77
  const frontY=Math.cos(angle)>0 ? faults.length-.15 : -.85
  const backX=frontX<0 ? measures.length-.6 : -.4
  const backY=frontY<0 ? faults.length-.6 : -.4
  const reference=project(backX,backY,report.baseline_risk ?? 0)
  const leftCorner = [...floor].sort((a,b)=>project(a[0],a[1],0).x-project(b[0],b[1],0).x)[0]
  return <>
    <svg className="vx-orbit" viewBox="23 -9 554 335" role="group" aria-label="Three-dimensional risk plot. Choose a point or inspect the 2D matrix."
      onPointerDown={e=>{if ((e.target as Element).closest('[data-scenario]')) return;cancelAnimationFrame(animation.current);drag.current={x:e.clientX,initial:angle};e.currentTarget.setPointerCapture(e.pointerId)}}
      onPointerMove={e=>{if(drag.current)setAngle(drag.current.initial+(e.clientX-drag.current.x)*.009)}}
      onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}}>
      <polygon points={pts(floor.map(([x,y])=>[x,y,0]))} transform="translate(0 7)" fill="var(--line-strong)" opacity=".65"/>
      <polygon points={pts(floor.map(([x,y])=>[x,y,0]))} fill="var(--floor, var(--surface))" stroke="var(--line-strong)" />
      {measures.map((m,x)=><polyline key={m} points={pts([[x,-.4,0],[x,faults.length-.6,0]])} stroke="var(--line)" />)}
      {faults.map((f,y)=><polyline key={f} points={pts([[-.4,y,0],[measures.length-.6,y,0]])} stroke="var(--line)" />)}
      <polygon points={pts(floor.map(([x,y])=>[x,y,report.threshold]))} fill="var(--alert)" fillOpacity=".2" stroke="var(--alert)" strokeWidth="1.2" strokeDasharray="5 4" />
      {report.baseline_risk!=null && <g><polyline points={pts([[backX,backY,0],[backX,backY,report.baseline_risk]])} stroke="var(--ink)" strokeDasharray="2 3"/><rect x={reference.x-4} y={reference.y-4} width="8" height="8" transform={`rotate(45 ${reference.x} ${reference.y})`} fill="var(--ink)"/><text x={reference.x} y={reference.y-12} textAnchor="middle">Original {pct(report.baseline_risk)}</text></g>}
      <polyline points={pts([[...leftCorner,0],[...leftCorner,max]])} stroke="var(--line-strong)" fill="none"/>
      {[0, 0.5, 1].map(fraction=>{
        const v=max*fraction,p=project(leftCorner[0],leftCorner[1],v)
        return <g key={fraction}><line x1={p.x-4} x2={p.x} y1={p.y} y2={p.y} stroke="var(--ink-muted)"/><text x={p.x-8} y={p.y+3} textAnchor="end">{pct(v,1)}</text></g>
      })}
      {nodes.map(({s,base,top,v})=>{
        if(v==null || (visibleFamily && faultLabel(s)!==visibleFamily))return null
        const active=s.id===selected.id
        const crossed=crossing(v,report) === true
        const c=FAMILY_INK[faultLabel(s)]
        return <g key={s.id} role="button" tabIndex={0} aria-label={s.measurement+' '+faultLabel(s)+' '+pct(v,3)} aria-pressed={active}
          onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(s)}}} data-scenario={s.id} onClick={()=>choose(s)} style={{cursor:'pointer'}}>
          <title>{s.measurement} · {faultLabel(s)} · {pct(v,3)}</title>
          <ellipse cx={base.x+2} cy={base.y+1} rx="8" ry="2.5" fill={c} opacity=".22"/>
          <path d={`M${base.x-3.5} ${base.y}V${top.y}l3.5 1v${base.y-top.y}z`} fill={c} opacity={active ? .96:.76}/>
          <path d={`M${base.x} ${base.y+1}V${top.y+1}l3.5 -1v${base.y-top.y}z`} fill={c} opacity={active ? .7:.42}/>
          <circle cx={top.x} cy={top.y} r={active?6:4.5} fill={c} stroke="var(--surface)" strokeWidth="1.5"/>
          <circle cx={top.x-1.2} cy={top.y-1.5} r="1.3" fill="white" opacity=".75"/>
          {crossed && <path d={`M${top.x-5} ${top.y-8}l5 -4 5 4`} stroke="var(--ink)" strokeWidth="2" fill="none"/>}
          {active && <circle cx={top.x} cy={top.y} r="10" fill="none" stroke="var(--ink)" strokeWidth="1.5"/>}
          <circle cx={top.x} cy={top.y} r="9" fill="transparent"/>
        </g>
      })}
      {measures.map((m,x)=>{const p=project(x,frontY,0);return <text key={m} x={p.x} y={p.y+12} textAnchor="middle">{m}</text>})}
      {faults.map((f,y)=>{const p=project(frontX,y,0);return <text key={f} x={p.x+(frontX<0?-7:7)} y={p.y+3} textAnchor={frontX<0?'end':'start'}>{FAULT_ABBREV[f] ?? f}</text>})}
    </svg>
    <div className="vx-families">{faults.map(f=><span key={f}><i style={{background:FAMILY_INK[f]}}/>{f}</span>)}<span>⌃ Threshold crossing</span></div>
    <div className="vx-controls vx-camera" aria-label="Camera">
      <Button onClick={()=>orbit(INITIAL)}>Isometric</Button><Button onClick={()=>orbit(-.17)}>By signal</Button><Button onClick={()=>orbit(-1.37)}>By fault</Button>
      <Button label="Orbit left" onClick={()=>orbit(angle-.24)}>↶ Orbit</Button><Button label="Orbit right" onClick={()=>orbit(angle+.24)}>Orbit ↷</Button>
      <Button label="Zoom out" disabled={zoom<=.8} onClick={()=>setZoom(z=>Math.max(.8,z-.1))}>−</Button><Button label="Zoom in" disabled={zoom>=1.2} onClick={()=>setZoom(z=>Math.min(1.2,z+.1))}>+</Button>
      <Button variant="quiet" onClick={()=>{orbit(INITIAL);setZoom(1)}}>Reset camera</Button>
    </div>
  </>
}

export function ScenarioMatrix({ scenarios, report, selected, choose, visibleFamily }: Props) {
  const measurements=[...new Set(scenarios.map(s=>s.measurement))]
  const faults=[...new Set(scenarios.map(faultLabel))].filter(f=>!visibleFamily||f===visibleFamily)
  return <div className="vx-matrix"><table><caption className="sr-only">Scenario risks by measurement and fault. Arrows indicate a change in alert decision.</caption>
    <thead><tr><th scope="col">Signal</th>{faults.map(f=><th key={f} scope="col">{f}</th>)}</tr></thead>
    <tbody>{measurements.map(m=><tr key={m}><th scope="row">{m}</th>{faults.map(f=>{
      const s=scenarios.find(v=>v.measurement===m && faultLabel(v)===f)
      if(!s)return <td key={f}>—</td>
      const v=report.scenario_risks[s.id] ?? null,c=crossing(v,report)
      return <td key={f}><button type="button" aria-label={`${m}, ${f}, ${pct(v,3)}${c?' crosses threshold':''}`} aria-pressed={s.id===selected.id} data-cross={c} onClick={()=>choose(s)}>{pct(v)}{c?' ↕':''}</button></td>
    })}</tr>)}</tbody>
  </table></div>
}
