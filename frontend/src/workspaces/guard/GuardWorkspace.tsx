import { useId, useMemo, useState } from 'react'
import { api, localResearch } from '../../api/client'
import { ResearchGuard } from './ResearchGuard'
import { VITALS, type GuardConfig, type IntegrityFlag, type IntegrityKind, type Timeline, type Vital } from '../../api/types'
import {EventInspector} from './EventInspector'
import { SignalComparison } from './SignalComparison'
import { PatientPicker } from '../../components/shell/PatientDrawer'
import { Icon, Notice, Pill, Section, Skeleton } from '../../components/ui/kit'
import { indexAt, NAMES, num, UNITS, useWidth } from '../../lib/format'
import { useApp } from '../../state/context'
import { useLoad, type Load } from '../../state/load'
import { ReplayControls, SourceNotice } from '../monitor/MonitorWorkspace'
import { lastRecorded, useTimeline } from '../monitor/timeline'

const KIND_NAME: Record<IntegrityKind, string> = {
  missing: 'Not recorded', stale: 'Stale', frozen: 'Frozen', implausible: 'Implausible value',
  suspicious_change: 'Abrupt change', drift: 'Drift',
}
const KIND_HELP: Partial<Record<IntegrityKind, string>> = {
  missing: 'No reading in that hourly row. Common for vitals that are charted intermittently.',
  stale: 'The last reading is older than the limit for that measurement, so the model is working from an old value.',
  frozen: 'Several identical readings in a row. Can be a stuck sensor, or a genuinely steady patient.',
}

export function GuardWorkspace() {
  const {hour} = useApp()
  const { tl, fallback } = useTimeline()
  const [config] = useLoad(api.guard)
  return (
    <div className="space-y-8">
      <PatientPicker />
      {tl ? <GuardView tl={tl} /> : fallback}
      {localResearch && tl && <ResearchGuard tl={tl} hour={hour}/>}
      <DetectorPanel config={config} />
    </div>
  )
}

function GuardView({ tl }: { tl: Timeline }) {
  const {hour,setHour,setPlaying}=useApp()
  const inspectHour=(h:number)=>{setPlaying(false);setHour(h)}
  const {measurement:channel,setMeasurement:selectChannel}=useApp()
  const counts = useMemo(() => {
    const c: Record<string, Record<string, number>> = {}
    for (const v of VITALS) c[v] = { missing: 0, stale: 0, frozen: 0 }
    for (const f of tl.flags) if (c[f.measurement]) c[f.measurement][f.kind] = (c[f.measurement][f.kind] ?? 0) + 1
    return c
  }, [tl])
  const atHour = tl.flags.filter((f) => f.hour === hour)

  return (
    <>
      <SourceNotice tl={tl} />
      <ReplayControls tl={tl} />
      {/* Integration slot: Kavana's IntegrityTimeline
          (frontend/src/components/integrity/IntegrityTimeline.tsx, official phase 2) can replace
          this matrix once merged. Inputs: flags, hours, selected hour, onSelectHour. */}
      <Section id="matrix-h" title="Integrity timeline"
        description="Select a cell to inspect its measurement and hour. Use the channel selector and hour slider for keyboard inspection."
        actions={<MatrixLegend />}>
        <div className="surface p-4 sm:p-5">
          <IntegrityMatrix tl={tl} hour={hour} onHour={inspectHour} channel={channel} onChannel={selectChannel} />
        </div>
      </Section>

      <EventInspector tl={tl}/>
      <SignalComparison tl={tl} hour={hour} selectHour={inspectHour} channel={channel} selectChannel={selectChannel} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="surface p-5 sm:p-6" aria-labelledby="ghour-h" aria-live="polite">
          <h2 id="ghour-h" className="t-heading">At hour {hour}</h2>
          <ul className="mt-3 divide-y divide-line">
            {VITALS.map((v) => {
              const i = indexAt(tl.hours, hour)
              const last = lastRecorded(tl.vitals[v], tl.hours, i)
              const fl = atHour.filter((f) => f.measurement === v)
              return (
                <li key={v} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <span>
                    <span className="font-medium">{NAMES[v]}</span>
                    <span className="t-small block">{last ? `${num(last.v, v === 'Temp' ? 1 : 0)} ${UNITS[v]}, ${last.age === 0 ? 'this hour' : `${last.age} h old`}` : 'not yet recorded'}</span>
                  </span>
                  <span className="flex flex-wrap gap-1.5">
                    {fl.length === 0 ? <Pill tone="teal"><Icon name="check" className="h-3.5 w-3.5" />No flag</Pill>
                      : fl.map((f) => <Pill key={f.kind} tone={f.kind === 'missing' ? 'neutral' : 'amber'} title={f.detail}>{KIND_NAME[f.kind]}</Pill>)}
                  </span>
                </li>
              )
            })}
          </ul>
          {atHour.some((f) => f.kind !== 'missing') && (
            <ul className="t-small mt-3 space-y-1">{atHour.filter((f) => f.kind !== 'missing').map((f, k) => <li key={k}>{NAMES[f.measurement]}: {f.detail}</li>)}</ul>
          )}
        </section>
        <section className="surface overflow-x-auto p-5 sm:p-6" aria-labelledby="gsum-h">
          <h2 id="gsum-h" className="t-heading">Across the whole stay</h2>
          <table className="mt-3 w-full min-w-[360px] text-[0.9375rem]">
            <caption className="sr-only">Number of hours with each flag, per vital sign</caption>
            <thead className="t-label text-left"><tr className="border-b border-line">
              <th scope="col" className="py-2 font-normal">Vital sign</th><th scope="col" className="text-right font-normal">Not recorded</th>
              <th scope="col" className="text-right font-normal">Stale</th><th scope="col" className="text-right font-normal">Frozen</th></tr></thead>
            <tbody>
              {VITALS.map((v) => (
                <tr key={v} className="border-b border-line last:border-0">
                  <th scope="row" className="py-2 text-left font-normal">{NAMES[v]}</th>
                  <td className="tabular text-right">{counts[v].missing} h</td>
                  <td className={`tabular text-right ${counts[v].stale ? 'text-amber-ink' : ''}`}>{counts[v].stale} h</td>
                  <td className={`tabular text-right ${counts[v].frozen ? 'text-amber-ink' : ''}`}>{counts[v].frozen} h</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="t-small mt-3">Out of {tl.hours.length} recorded hours. Flags were found in the recorded data; none are simulated here.</p>
        </section>
      </div>
      <Notice tone="info" title="A flag is not a diagnosis of the sensor">
        These patterns are worth verifying at the bedside. An unusual or unchanging value can be real physiology, so GUARD never
        assumes a measurement is wrong. To see what a genuinely failing sensor does to the risk estimate, use the Lab.
      </Notice>
    </>
  )
}

const ROW_H = 22
const LABEL_W = 132

export function IntegrityMatrix({ tl, hour, onHour, channel, onChannel }: { tl: Timeline; hour: number; onHour: (h: number) => void; channel: Vital; onChannel:(v:Vital)=>void }) {
  const stripeId=useId().replace(/:/g,'')
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const W = Math.max(width, 220)
  const n = tl.hours.length
  const cw = (W - LABEL_W) / Math.max(n, 1)
  const H = VITALS.length * ROW_H + 26
  const byCell = useMemo(() => {
    const m = new Map<string, IntegrityFlag[]>()
    for (const f of tl.flags) {
      const k = `${f.measurement}@${f.hour}`
      m.set(k, [...(m.get(k) ?? []), f])
    }
    return m
  }, [tl])
  const columnIndex = useMemo(() => new Map(tl.hours.map((h, i) => [h, i])), [tl.hours])
  const col = (h: number) => LABEL_W + (columnIndex.get(h) ?? 0) * cw
  const step = Math.max(1, Math.ceil(n / Math.floor((W - LABEL_W) / 56)))
  const xt = tl.hours.filter((_, i) => i % step === 0)
  const shown = hover ?? hour

  function pick(e: React.MouseEvent<SVGRectElement>, commit: boolean) {
    const r = e.currentTarget.getBoundingClientRect()
    const i = Math.min(n - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * n)))
    if (commit) {
      const row=Math.min(VITALS.length-1,Math.max(0,Math.floor((e.clientY-r.top)/r.height*VITALS.length)))
      onChannel(VITALS[row])
      onHour(tl.hours[i])
    } else setHover(tl.hours[i])
  }

  return (
    <div ref={ref} className="relative">
      <svg width={W} height={H} role="img" className="block select-none"
        aria-label={`Integrity flags for six vital signs over ${n} hours. The table "Across the whole stay" gives the same counts.`}>
        <defs><pattern id={stripeId} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="4" fill="var(--amber-wash)" />
          <path d="M-1 1L1 -1 M0 4L4 0 M3 5L5 3" stroke="var(--coral-ink)" strokeWidth="1.7"/>
        </pattern></defs>
        {VITALS.map((v, r) => (
          <g key={v}>
            <text x={0} y={r * ROW_H + ROW_H / 2} dy="0.32em" className="axis-text" fontWeight={v===channel?700:400}>{NAMES[v]}</text>
            <rect x={LABEL_W} y={r * ROW_H + 2} width={W - LABEL_W} height={ROW_H - 4} rx={3} fill="var(--sunken)" />
            {tl.hours.map((h) => {
              const fl = byCell.get(`${v}@${h}`)
              if (!fl) return null
              const warn = fl.some((f) => f.kind !== 'missing')
              return <rect key={h} x={col(h) + (cw > 3 ? 0.5 : 0)} y={r * ROW_H + 2} width={Math.max(cw - (cw > 3 ? 1 : 0), 1)} height={ROW_H - 4}
                fill={fl.some(f=>f.kind==='frozen') ? `url(#${stripeId})` : warn ? 'var(--amber-mark)' : 'var(--missing)'} opacity={warn ? 1 : 0.65} />
            })}
          </g>
        ))}
        {xt.map((h) => <text key={h} x={col(h) + cw / 2} y={H - 6} textAnchor="middle" className="axis-text">{h} h</text>)}
        <rect x={col(shown)} y={0} width={Math.max(cw, 2)} height={VITALS.length * ROW_H} fill="none" stroke="var(--ink)" strokeWidth={1.5} rx={2} />
        <rect x={LABEL_W} y={0} width={W - LABEL_W} height={VITALS.length * ROW_H} fill="transparent" className="cursor-pointer"
          onPointerMove={(e) => pick(e, false)} onPointerLeave={() => setHover(null)} onClick={(e) => pick(e, true)} />
      </svg>
      {hover != null && hover !== hour && <p className="t-small mt-1">Hour {hover}. Select to inspect it.</p>}
    </div>
  )
}

function MatrixLegend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] text-ink-muted">
      <li className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm bg-[var(--missing)] opacity-60" />Not recorded</li>
      <li className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm bg-amber-mark" />Stale / other flag</li>
      <li className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm" style={{background:'repeating-linear-gradient(135deg,var(--coral-ink) 0 2px,var(--amber-wash) 2px 4px)'}}/>Frozen</li>
      <li className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm border-2 border-ink" />Selected hour</li>
    </ul>
  )
}

function DetectorPanel({ config }: { config: Load<GuardConfig> }) {
  return (
    <Section id="det-h" title="Integrity checks" description="What GUARD looks for. Checks without a sourced reference stay off rather than guess.">
      {config.state === 'loading' && <Skeleton className="h-40" />}
      {config.state === 'error' && <Notice tone="alert" title="Check configuration unavailable">{config.message}</Notice>}
      {config.state === 'ready' && (
        <>
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {config.data.detectors.map((d) => (
              <li key={d.kind} className={`rounded-xl border p-4 ${d.enabled ? 'border-line bg-surface' : 'hatch-grey border-dashed border-line-strong'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{KIND_NAME[d.kind]}</span>
                  {d.enabled ? <Pill tone="teal">Active</Pill> : <Pill tone="neutral">Off</Pill>}
                </div>
                <p className="mt-1 text-[0.9375rem]">Rule: {d.rule}.</p>
                {KIND_HELP[d.kind] && <p className="t-small mt-1">{KIND_HELP[d.kind]}</p>}
                {d.kind === 'stale' && typeof d.max_age_hours === 'object' && d.max_age_hours != null && (() => {
                  const a = d.max_age_hours as Record<string, number>
                  return <p className="t-small mt-1">Limits: {a.HR} h for vital signs, {a.Lactate} h for laboratory values.</p>
                })()}
                {d.status && <p className="t-small mt-1 font-medium">{d.status.replace(/^off: /, 'Off because ')}.</p>}
              </li>
            ))}
          </ul>
          <p className="t-small mt-3">{config.data.note}</p>
        </>
      )}
    </Section>
  )
}
