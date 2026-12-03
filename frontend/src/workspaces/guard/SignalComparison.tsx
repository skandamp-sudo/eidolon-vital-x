import { useState } from 'react'
import { VITALS, type Timeline, type Vital } from '../../api/types'
import { TimeChart } from '../../charts/TimeChart'
import { indexAt, NAMES, num, UNITS } from '../../lib/format'

type Props = {
  tl: Timeline
  hour: number
  selectHour: (h:number)=>void
  channel: Vital
  selectChannel: (v:Vital)=>void
}

export function SignalComparison({tl,hour,selectHour,channel,selectChannel}:Props) {
  const [other,setOther]=useState<Vital>('HR')
  const [hover,setHover]=useState<number|null>(null)
  const second=other===channel ? (channel==='HR'?'Resp':'HR') : other
  const events=tl.flags.filter(f=>f.measurement===channel)
  const eventHours=[...new Set(events.map(f=>f.hour))].sort((a,b)=>a-b)
  const now=events.filter(f=>f.hour===hour)
  const previous=eventHours.filter(h=>h<hour).at(-1),next=eventHours.find(h=>h>hour)
  const row=indexAt(tl.hours,hour)
  return <section className="surface overflow-hidden" aria-labelledby="compare-h">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
      <h2 id="compare-h" className="t-heading">Signal comparison</h2>
      <span className="t-small">Shared hour axis · Independent measurement scales</span>
    </header>
    <div className="grid gap-px bg-line md:grid-cols-2">
      {[channel,second].map((v,track)=>{
        const reading=tl.vitals[v][row], flags=tl.flags.filter(f=>f.measurement===v)
        return <div key={track} className="min-w-0 bg-surface px-4 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="t-small">{track===0?'Investigate':'Compare with'}
              <select className="ml-2 rounded border border-line bg-surface px-2 py-1 text-ink" value={v}
                onChange={e=>track===0?selectChannel(e.target.value as Vital):setOther(e.target.value as Vital)}>
                {VITALS.filter(m=>track===0||m!==channel).map(m=><option key={m} value={m}>{NAMES[m]}</option>)}
              </select>
            </label>
            <strong className="tabular text-sm">{reading==null?'No reading':`${num(reading,v==='Temp'?1:0)} ${UNITS[v]}`}</strong>
          </div>
          <TimeChart onSelectHour={h=>{selectChannel(v);selectHour(h)}} compact title={`${NAMES[v]} signal with integrity flags`} hours={tl.hours} height={130}
            lines={[{key:v,label:NAMES[v],values:tl.vitals[v],color:track===0?'var(--teal-mark)':'var(--ink-muted)'}]}
            cursor={hour} revealTo={hour} onHoverHour={setHover} hoverHour={hover} flags={flags} yFormat={n=>n.toFixed(v==='Temp'?1:0)}/>
        </div>
      })}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-sunken px-4 py-3">
      <div className="min-w-0 flex-1"><h3 className="font-semibold">{NAMES[channel]} at hour {hour}</h3>
        {now.length ? <ul className="t-small">{now.map(f=><li key={f.kind}><strong className="text-amber-ink">{f.kind}</strong> · {f.detail}</li>)}</ul>:
          <p className="t-small">No recorded integrity flag for this channel at this hour.</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="rounded border border-line-strong bg-surface px-3 py-2 text-sm disabled:opacity-45" disabled={previous==null}
          onClick={()=>{if(previous!=null)selectHour(previous)}}>Previous event</button>
        <button type="button" className="rounded border border-line-strong bg-surface px-3 py-2 text-sm disabled:opacity-45" disabled={next==null}
          onClick={()=>{if(next!=null)selectHour(next)}}>Next event</button>
      </div>
    </div>
  </section>
}
