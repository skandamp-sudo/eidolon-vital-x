import {VITALS} from '../../api/types'
import {NAMES} from '../../lib/format'
import { useId } from 'react'
import { useApp } from '../../state/context'

type Phase = 'ready' | 'processing' | 'review' | 'unavailable'
// Cross-sections of an illustrative folded ring. No geometry encodes a clinical value.
const tau = 2 * Math.PI
function project(a: number, b: number) {
  const fold = b + .78 * Math.sin(2 * a - .4)
  const radius = 1 + .42 * Math.cos(fold) + .1 * Math.sin(3 * a)
  const x = radius * Math.cos(a), y = radius * Math.sin(a)
  const z = .52 * Math.sin(fold) + .29 * Math.sin(2 * a + .3)
  const height = .66 * y - .75 * z
  return { x: 202 + 91 * (x + .35 * height), y: 132 + 91 * (height - .35 * x), depth: .75 * y + .66 * z }
}
const flutes = Array.from({length: 108}, (_, i) => {
  const a = tau * i / 108
  const edge = Array.from({length: 41}, (_, j) => {
    const p = project(a, tau * j / 40)
    return p.x.toFixed(1) + ',' + p.y.toFixed(1)
  }).join(' ')
  return {edge, tone: (i / 108 * 360 + 160) % 360, depth: project(a, 0).depth, i}
}).sort((a,b)=>a.depth-b.depth)

export function PrismCore({ phase, status, detail, miniature = false, orbit=false }: {
  phase: Phase; status: string; detail?: string; miniature?: boolean; orbit?: boolean
}) {
  const id = useId()
  const { connection, model,measurement,setMeasurement } = useApp()
  const mode = connection === 'online' && model.state === 'ready' ? phase : 'unavailable'
  const label = connection === 'offline' ? 'API offline' : connection === 'checking' ? 'Connecting'
    : model.state !== 'ready' ? 'Model unavailable' : status
  return <figure className={'prism-core' + (miniature ? ' prism-mini' : '')} data-phase={mode}>
    <svg viewBox="0 0 400 266" aria-hidden={orbit?undefined:true} role={orbit?'group':undefined} aria-label={orbit?'Measurement orbits':undefined}>
      <defs><linearGradient id={id} x1="0%" y1="0%" x2="85%" y2="100%">
        <stop stopColor="#fff0d0"/><stop offset=".27" stopColor="#a8efd6"/><stop offset=".54" stopColor="#92b5bc"/><stop offset=".73" stopColor="#c1a0ec"/><stop offset="1" stopColor="#ffbaae"/>
      </linearGradient></defs>
      <g className="prism-orbits" fill="none" stroke="currentColor">
        <ellipse cx="202" cy="140" rx="173" ry="79" transform="rotate(-22 202 140)"/>
        <ellipse cx="202" cy="140" rx="166" ry="89" strokeDasharray="1 6" transform="rotate(24 202 140)"/>
      </g>
      <g className="prism-shell">{flutes.map(({edge,tone,i})=><polygon key={i} points={edge}
        fill={'url(#'+id+')'} stroke={'hsl('+tone+' 38% 37%)'} strokeWidth=".85" />)}</g>
      {orbit && VITALS.map((v,i)=>{
        const theta=(i+.35)*Math.PI/3,x=200+160*Math.cos(theta),y=134+91*Math.sin(theta)
        return <g key={v} transform={`translate(${x} ${y})`} className="syn-orbit-pin" role="button" tabIndex={0}
          aria-label={'Select '+NAMES[v]+' orbit'} aria-pressed={measurement===v} onClick={()=>setMeasurement(v)}
          onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setMeasurement(v)}}}>
          <rect x="-18" y="-10" rx="10" width="36" height="20"/><text textAnchor="middle" y="3.5">{v}</text></g>
      })}
    </svg>
    <figcaption><span className="prism-key">{miniature ? 'Conceptual core' : 'Intelligence core · conceptual'}</span>
      <strong>{label}</strong>{detail && <small>{detail}</small>}</figcaption>
  </figure>
}
