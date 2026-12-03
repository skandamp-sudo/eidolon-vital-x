import { useEffect, useMemo, useState } from 'react'
import { VITALS, type Timeline, type Vital } from '../../api/types'
import { TimeChart } from '../../charts/TimeChart'
import { PatientPicker } from '../../components/shell/PatientDrawer'
import { Button, Icon, Notice, Pill, Section, Segmented } from '../../components/ui/kit'
import { indexAt, NAMES, num, pct, reducedMotion, UNITS } from '../../lib/format'
import { useApp } from '../../state/context'
import { PatientAtlas } from './PatientAtlas'
import { lastRecorded, useTimeline } from './timeline'

type Speed = '1' | '2' | '4'
const SPEEDS: { value: Speed; label: string }[] = [{ value: '1', label: '1×' }, { value: '2', label: '2×' }, { value: '4', label: '4×' }]

export function ReplayControls({ tl, playable = true }: { tl: Timeline; playable?: boolean }) {
  const {hour,setHour,playing:wantPlay,setPlaying,speed,setSpeed,measurement}=useApp()
  const first = tl.hours[0] ?? 1
  const last = tl.hours[tl.hours.length - 1] ?? 1
  const playing = wantPlay && hour < last
  useEffect(() => {
    if (!playable || !playing) return
    const next=tl.hours[tl.hours.indexOf(hour)+1]
    if(next==null)return
    const t = setTimeout(() => {setHour(next);if(next===last)setPlaying(false)}, (reducedMotion() ? 900 : 550) / Number(speed))
    return () => clearTimeout(t)
  }, [playable, playing, tl.hours, hour, speed, setHour,last,setPlaying])
  function jump(h:number){setPlaying(false);setHour(h)}
  const after=tl.hours.filter(h=>h>hour)
  const event=tl.flags.find(f=>f.measurement===measurement && f.hour>hour)
  const nextReading=after.find(h=>tl.vitals[measurement][tl.hours.indexOf(h)]!=null)
  const nextCross=after.find(h=>{const i=tl.hours.indexOf(h),a=tl.risk[i-1],b=tl.risk[i];return a!=null&&b!=null&&(a>=tl.policy.threshold)!==(b>=tl.policy.threshold)})
  return (
    <div className="surface flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3">
      {playable && (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" label={playing ? 'Pause replay' : 'Play replay'}
            onClick={() => { if (hour >= last) setHour(first); setPlaying(!playing) }}>
            <Icon name={playing ? 'pause' : 'play'} className="h-4 w-4" />{playing ? 'Pause' : 'Play'}
          </Button>
          <Button variant="quiet" label="Reset to the first hour" onClick={() => { setPlaying(false); setHour(first) }}>
            <Icon name="reset" className="h-4 w-4" />Reset
          </Button>
          <Segmented label="Replay speed" value={speed} onChange={setSpeed} options={SPEEDS} />
        </div>
      )}
      <label className="flex min-w-[220px] flex-1 items-center gap-3">
        <span className="t-label whitespace-nowrap">Hour in ICU</span>
        <input type="range" min={first} max={last} step={1} value={hour} className="h-2 min-w-0 flex-1 accent-[var(--teal)]"
          onChange={(e) => { setPlaying(false); setHour(Number(e.target.value)) }} aria-valuetext={`Hour ${hour} of ${last}`} />
        <span className="t-figure whitespace-nowrap text-right text-lg">{hour}<span className="t-small font-sans"> of {last}</span></span>
      </label>
      <div className="syn-jumps">
        <Button disabled={hour<=first} onClick={()=>jump(tl.hours[tl.hours.indexOf(hour)-1])}>Previous hour</Button><Button disabled={hour>=last} onClick={()=>jump(tl.hours[tl.hours.indexOf(hour)+1])}>Next hour</Button>
        <Button disabled={!event} onClick={()=>event&&jump(event.hour)}>Next {measurement} flag</Button><Button disabled={nextReading==null} onClick={()=>nextReading!=null&&jump(nextReading)}>Next {measurement} reading</Button>
        <Button disabled={nextCross==null} onClick={()=>nextCross!=null&&jump(nextCross)}>Next alert crossing</Button>
      </div>
    </div>
  )
}

export function SourceNotice({ tl }: { tl: Timeline }) {
  return tl.source === 'synthetic'
    ? <Notice tone="synthetic" title="Synthetic case">Generated for demonstration. Not a real patient and not a clinical pattern.</Notice>
    : <Notice tone="info">Historical stay from the PhysioNet/CinC 2019 calibration partition, replayed one recorded hour at a time. Never seen in model training.</Notice>
}

export function MonitorWorkspace() {
  const { tl, fallback } = useTimeline()
  if (!tl) return <div className="space-y-6"><PatientPicker />{fallback}</div>
  return <MonitorView tl={tl} />
}

function MonitorView({ tl }: { tl: Timeline }) {
  const { hour, go,setHour,setPlaying } = useApp()
  const {measurement:vital,setMeasurement:selectVital}=useApp()
  const [hover, setHover] = useState<number | null>(null)
  const i = indexAt(tl.hours, hour)
  const risk = i >= 0 ? tl.risk[i] : null
  const t = tl.policy.threshold
  const allRisk = tl.risk.filter((r): r is number => r != null)
  const riskMax = Math.max(t * 2.5, ...allRisk) * 1.12
  const flagsNow = tl.flags.filter((f) => f.hour === hour && f.kind !== 'missing')
  const byVital = useMemo(() => Object.fromEntries(VITALS.map((v) => [v, tl.flags.filter((f) => f.measurement === v)])), [tl])
  const above = risk != null && risk >= t

  return (
    <div className="space-y-8">
      <div className="replay-command"><PatientPicker /><ReplayControls tl={tl}/></div>
      {i >= 0 && <PatientAtlas key={tl.patient_ref} tl={tl} i={i} v={vital} select={selectVital} />}
      <SourceNotice tl={tl} />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="surface min-w-0 p-5 sm:p-6" aria-labelledby="risk-h">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="risk-h" className="t-heading">Estimated sepsis risk, hour by hour</h2>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] text-ink-muted">
              <li className="flex items-center gap-1.5"><span className="inline-block w-5 border-t-[2.5px] border-teal-mark" />Model risk</li>
              <li className="flex items-center gap-1.5"><span className="inline-block w-5 border-t-2 border-dashed border-alert" />Alert threshold</li>
              {tl.dataset_label && <li className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-5 rounded-sm bg-outcome" />Dataset outcome label</li>}
            </ul>
          </div>
          <TimeChart title={`Model risk by hour for ${tl.patient_ref}, alert threshold ${pct(t)}`} hours={tl.hours} height={360}
            lines={[{ key: 'risk', label: 'Model risk', values: tl.risk, color: 'var(--teal-mark)', width: 2.75 }]}
            yDomain={[0, riskMax]} yFormat={(v) => pct(v, 1)} threshold={{ value: t, label: `threshold ${pct(t)}` }}
            outcome={tl.dataset_label} revealTo={hour} cursor={hour} onSelectHour={h=>{setPlaying(false);setHour(h)}} hoverHour={hover} onHoverHour={setHover} />
          <p className="t-small prose-measure mt-3">
            Each hour’s estimate uses only measurements recorded up to that hour.
            {tl.dataset_label && ' The label lane is the dataset’s outcome annotation (positive from 6 h before sepsis onset). It is shown for research replay and is never an input to the model.'}
          </p>
        </section>

        {/* Selected-hour assessment. Integration slot: Kavana's RiskStatus
            (frontend/src/components/risk/RiskStatus.tsx, official phase 1) replaces the
            headline block below once merged. Inputs: risk, threshold, verdict. */}
        <aside className="surface flex flex-col p-5 sm:p-6" aria-labelledby="hour-h">
          <h2 id="hour-h" className="t-label">Assessment at hour {hour}</h2>
          <div aria-live="polite">
            {risk == null ? (
              <div className="hatch-grey mt-3 rounded-xl border border-line p-4">
                <p className="t-title">Risk unavailable</p>
                <p className="mt-1 text-[0.9375rem]">The model produced no estimate at this hour. This is not low risk.</p>
              </div>
            ) : (
              <>
                <p className={`t-figure mt-2 text-[3.25rem] leading-none ${above ? 'text-alert' : ''}`}>{pct(risk)}</p>
                <p className="mt-3">
                  {above
                    ? <Pill tone="alert"><Icon name="alert" className="h-3.5 w-3.5" />At or above the alert threshold</Pill>
                    : <Pill tone="neutral">Below the alert threshold</Pill>}
                </p>
                <p className="mt-3 text-[0.9375rem]">
                  {above
                    ? 'In this research setting the model would raise an alert for clinical review.'
                    : 'The model would not raise an alert. A low estimate is not evidence that the patient is safe.'}
                </p>
              </>
            )}
          </div>
          <dl className="rule-t mt-5 grid grid-cols-2 gap-4 pt-4">
            <div><dt className="t-label">Alert threshold</dt><dd className="t-figure text-lg">{pct(t)}</dd></div>
            <div><dt className="t-label">Output</dt><dd className="text-[0.9375rem]">{tl.calibrated ? 'Calibrated probability' : 'Uncalibrated score'}</dd></div>
          </dl>
          <p className="t-small mt-2">Chosen to flag 80% of positive-label hours in the calibration partition. A research operating point, not a clinical cut-off.</p>
          <div className="rule-t mt-5 pt-4">
            <h3 className="font-semibold">Observed patterns at this hour</h3>
            {flagsNow.length === 0
              ? <p className="t-small mt-1">No stale or frozen pattern on the monitored vitals.</p>
              : <ul className="mt-1 space-y-1 text-[0.9375rem]">{flagsNow.map((f, k) => <li key={k}><span className="font-medium">{NAMES[f.measurement] ?? f.measurement}</span>: <span className="text-amber-ink">{f.kind}</span>, {f.detail}</li>)}</ul>}
            <p className="t-small mt-2">A flag marks a pattern worth verifying at the bedside. It does not mean the sensor is faulty.</p>
          </div>
          <div className="mt-auto pt-5">
            <Button onClick={() => go('lab')} className="w-full"><Icon name="lab" className="h-4 w-4" />Stress-test this hour in the Lab</Button>
          </div>
        </aside>
      </div>

      <Section id="vitals-h" title="Monitored vital signs"
        description="Hover a chart to inspect that hour across all six. Ticks under each chart: grey means not recorded that hour; amber marks a stale or frozen pattern."
        actions={<FlagLegend />}>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {VITALS.map((v) => <VitalPanel key={v} selected={v===vital} v={v} tl={tl} i={i} hour={hour} hover={hover} setHover={setHover} flags={byVital[v]} />)}
        </div>
      </Section>
      {tl.notes.length > 0 && <ul className="t-small list-disc space-y-1 pl-5">{tl.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
      <p className="t-small">{tl.disclaimer}</p>
    </div>
  )
}

function VitalPanel({ v, selected, tl, i, hour, hover, setHover, flags }: {
  selected: boolean; v: Vital; tl: Timeline; i: number; hour: number; hover: number | null; setHover: (h: number | null) => void; flags: Timeline['flags']
}) {
  const {setMeasurement,setHour,setPlaying}=useApp()
  const last = lastRecorded(tl.vitals[v], tl.hours, i)
  return (
    <div onClick={()=>setMeasurement(v)} className={`surface min-w-0 p-4 ${selected ? 'ring-2 ring-teal' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold"><button onClick={()=>setMeasurement(v)} aria-pressed={selected}>{NAMES[v]}</button>{selected && <span className="t-small ml-2">Selected</span>}</h3>
          <p className="t-small">{UNITS[v]}</p>
        </div>
        <div className="text-right">
          {last ? (
            <>
              <p className="t-figure text-2xl">{num(last.v, v === 'Temp' ? 1 : 0)}</p>
              <p className={`text-[0.8125rem] ${last.age === 0 ? 'text-ink-muted' : 'text-amber-ink'}`}>
                {last.age === 0 ? 'recorded this hour' : `recorded ${last.age} h ago`}
              </p>
            </>
          ) : <p className="t-small">not yet recorded</p>}
        </div>
      </div>
      <TimeChart compact title={`${NAMES[v]} by hour up to hour ${hour}`} hours={tl.hours} height={150}
        lines={[{ key: v, label: NAMES[v], values: tl.vitals[v], color: {HR:'var(--coral-ink)',Resp:'var(--orchid-ink)',O2Sat:'var(--turquoise-ink)',MAP:'var(--rose-ink)',SBP:'var(--peach-ink)',Temp:'var(--teal-mark)'}[v], width: 2 }]}
        revealTo={hour} cursor={hour} flags={flags} yFormat={(x) => x.toFixed(v === 'Temp' ? 1 : 0)}
        onSelectHour={h=>{setPlaying(false);setHour(h)}} hoverHour={hover} onHoverHour={setHover} />
    </div>
  )
}

export function FlagLegend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] text-ink-muted">
      <li className="flex items-center gap-1.5"><span className="inline-block h-3 w-1.5 rounded-sm bg-[var(--missing)]" />Not recorded</li>
      <li className="flex items-center gap-1.5"><span className="inline-block h-3 w-1.5 rounded-sm bg-amber-mark" />Stale or frozen</li>
    </ul>
  )
}
