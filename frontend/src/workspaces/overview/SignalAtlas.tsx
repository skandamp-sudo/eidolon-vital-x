import { useId } from 'react'
import type { Timeline, Vital } from '../../api/types'
import {useApp} from '../../state/context'
import { NAMES, num, UNITS } from '../../lib/format'

const channels: Vital[] = ['HR', 'MAP', 'SBP', 'O2Sat', 'Resp', 'Temp']

/** A separate vertical scale per vital keeps the projection independent of unit choice.
 * Missing samples break the ribbon. Only contiguous observations are connected. */
export function SignalAtlas({ tl, hour, onHour }: { tl: Timeline; hour: number; onHour: (hour: number) => void }) {
  const {measurement:selected,setMeasurement:setSelected}=useApp()
  const id = useId()
  const first = tl.hours[0], last = tl.hours.at(-1) ?? first
  const x = (h: number) => 44 + (h - first) / Math.max(1, last - first) * 266
  const row = tl.hours.indexOf(hour)
  return <div className="atlas">
    <div className="atlas-header"><span className="instrument-label">Patient signal atlas</span><span>{tl.patient_ref} · {tl.source}</span></div>
    <svg className="atlas-plate" viewBox="0 0 410 185" role="img" aria-labelledby={id}>
      <title id={id}>Six recorded vital histories, normalized independently. Selected {NAMES[selected]} at hour {hour}: {num(tl.vitals[selected][row])} {UNITS[selected]}.</title>
      {[0, .25, .5, .75, 1].map(f => <path key={f} d={`M${44 + 266*f} 161 l76 -86`} stroke="#314954" fill="none" strokeDasharray="2 4" />)}
      {channels.map((v,i) => {
        const shift=(5-i)*15, floor=157-(5-i)*16
        const vals=tl.vitals[v], obs=vals.filter((a): a is number => a!=null)
        const min=Math.min(...obs), span=Math.max(...obs)-min
        const height=(value:number) => 6 + (span ? (value-min)/span : 0.5)*38
        const segments: string[][]=[]
        vals.forEach((value,k)=>{
          if(value==null)return
          if(!k || vals[k-1]==null || tl.hours[k]-tl.hours[k-1]!==1) segments.push([])
          segments.at(-1)?.push(`${x(tl.hours[k])+shift},${floor-height(value)}`)
        })
        const active=v===selected, color=['#6ee7b7','#c4b5fd','#fda4af','#5eead4','#fdba74','#f9a8d4'][i]
        return <g key={v}>
          <path d={`M${44+shift} ${floor} h266`} stroke="#34505b" />
          {segments.map((seg,k)=>{
            const left=seg[0].split(',')[0], right=seg.at(-1)!.split(',')[0]
            return <g key={k}><polygon points={`${left},${floor} ${seg.join(' ')} ${right},${floor}`} fill={color} fillOpacity={active ? .24 : .13}/>
              {seg.length===1 ? <circle cx={left} cy={seg[0].split(',')[1]} r="1.5" fill={color}/> : <polyline points={seg.join(' ')} fill="none" stroke={color} strokeWidth={active?2.2:1.35}/>}
            </g>
          })}
          {active && vals[row]!=null && <circle cx={x(hour)+shift} cy={floor-height(vals[row]!)} r="3.5" fill="#fff" stroke={color} strokeWidth="2"/>}
        </g>
      })}
      <text x="42" y="180">H{first}</text><text x="307" y="180" textAnchor="end">H{last}</text>
    </svg>
    <div className="atlas-channels" aria-label="Inspect signal">{channels.map(v=><button type="button" key={v} aria-label={NAMES[v]} aria-pressed={selected===v} onClick={()=>setSelected(v)}>{v}</button>)}</div>
    <div className="atlas-control"><label>Hour {hour}<input aria-label="Atlas replay hour" type="range" min="0" max={tl.hours.length-1} value={Math.max(0,row)} onChange={e=>onHour(tl.hours[Number(e.target.value)])}/></label>
      <output>{num(tl.vitals[selected][row])}{tl.vitals[selected][row]!=null ? ' '+UNITS[selected] : ''}</output></div>
    <small>Independent channel scales · gaps indicate missing observations</small>
  </div>
}
