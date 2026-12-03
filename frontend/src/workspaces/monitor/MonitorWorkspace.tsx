import { useEffect, useMemo, useState } from 'react'
import { VITALS, type Timeline } from '../../api/types'
import { TimeChart } from '../../charts/TimeChart'
import { indexAt, NAMES, num, pct, reducedMotion, UNITS } from '../../lib/format'

type Props = { timeline: Timeline; hour: number; onHour: (h: number) => void }

export function ReplayBar({ timeline, hour, onHour, playable = true }: Props & { playable?: boolean }) {
  const [wantPlay, setPlaying] = useState(false)
  const first = timeline.hours[0] ?? 1
  const last = timeline.hours[timeline.hours.length - 1] ?? 1
  const playing = wantPlay && hour < last
  useEffect(() => {
    if (!playing) return
    const t = setTimeout(() => onHour(hour + 1), reducedMotion() ? 600 : 250)
    return () => clearTimeout(t)
  }, [playing, hour, onHour])
  return (
    <div className="flex flex-wrap items-center gap-3">
      {playable && (
        <button type="button" onClick={() => { if (hour >= last) onHour(first); setPlaying(!playing) }}
          className="rounded-md bg-cyan/15 px-3 py-1.5 text-sm font-medium text-cyan hover:bg-cyan/25">
          {playing ? 'Pause replay' : hour >= last ? 'Replay from start' : 'Play replay'}
        </button>
      )}
      <label className="flex min-w-60 flex-1 items-center gap-3 text-sm">
        <span className="text-ink-muted">Hour</span>
        <input type="range" min={first} max={last} step={1} value={hour} className="flex-1"
          onChange={(e) => { setPlaying(false); onHour(Number(e.target.value)) }} aria-valuetext={`Hour ${hour} of ${last}`} />
        <span className="tabular w-20 text-right">{hour} of {last}</span>
      </label>
    </div>
  )
}

export function SourceNotice({ timeline }: { timeline: Timeline }) {
  return timeline.source === 'synthetic' ? (
    <p className="hatch-amber rounded-md border border-amber/40 px-3 py-2 text-sm">
      Synthetic case: generated for demonstration, not a real patient and not a clinical pattern.
    </p>
  ) : (
    <p className="text-sm text-ink-muted">
      Historical stay from the PhysioNet/CinC 2019 calibration partition, replayed hour by hour.
    </p>
  )
}

export function MonitorWorkspace({ timeline, hour, onHour }: Props) {
  const i = indexAt(timeline.hours, hour)
  const risk = i >= 0 ? timeline.risk[i] : null
  const threshold = timeline.policy.threshold
  const flagsNow = timeline.flags.filter((f) => f.hour === hour)
  const byVital = useMemo(() => Object.fromEntries(VITALS.map((v) =>
    [v, timeline.flags.filter((f) => f.measurement === v)])), [timeline])
  const riskMax = Math.max(threshold * 2, ...timeline.risk.filter((r): r is number => r != null)) * 1.1

  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold tabular">{timeline.patient_ref}</h2>
          <SourceNotice timeline={timeline} />
        </div>
      </section>
      <ReplayBar timeline={timeline} hour={hour} onHour={onHour} />

      <section className="grid gap-4 xl:grid-cols-[1fr_300px]">
        <div className="panel p-4">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display font-semibold">Sepsis risk over the stay</h3>
            <Legend items={[
              ['line', 'var(--color-cyan-mark)', 'Model risk (calibrated)'],
              ['dash', 'var(--color-ink-muted)', 'Alert threshold'],
              ...(timeline.dataset_label ? [['hatch', '', 'Dataset label positive'] as const] : []),
            ]} />
          </div>
          <TimeChart title={`Model risk by hour for ${timeline.patient_ref}`} hours={timeline.hours} height={240}
            lines={[{ key: 'risk', label: 'Risk', values: timeline.risk, color: 'var(--color-cyan-mark)' }]}
            yDomain={[0, riskMax]} yFormat={(v) => pct(v)} threshold={{ value: threshold, label: 'threshold' }}
            labelBand={timeline.dataset_label} revealTo={hour} cursor={hour} />
          <p className="mt-2 text-xs text-ink-muted">
            Each hour's risk uses only measurements recorded up to that hour. The shaded label band is the
            dataset's outcome annotation (6 h before onset onwards), shown for research replay, never used by the model.
          </p>
        </div>

        {/* Inline readout. Kavana's RiskStatus component (official phase 1) replaces this block
            once merged: same inputs (risk, threshold, verdict). */}
        <aside className="panel p-4" aria-live="polite">
          <h3 className="text-sm text-ink-muted">Hour {hour}</h3>
          {risk == null ? (
            <div className="hatch-grey mt-2 rounded-md border border-rule p-3">
              <p className="font-display text-xl font-semibold">Risk unavailable</p>
              <p className="text-sm text-ink-muted">The model produced no estimate. This is not low risk.</p>
            </div>
          ) : (
            <>
              <p className="font-display mt-1 text-4xl font-semibold tabular">{pct(risk)}</p>
              <p className="mt-1 text-sm">
                {risk >= threshold
                  ? <>At or above the alert threshold of <span className="tabular">{pct(threshold)}</span></>
                  : <>Below the alert threshold of <span className="tabular">{pct(threshold)}</span></>}
              </p>
            </>
          )}
          <p className="mt-3 text-xs text-ink-muted">
            Check how sensitive this estimate is to sensor faults in the Lab workspace.
          </p>
          <h4 className="mt-4 text-sm font-semibold">Integrity flags this hour</h4>
          {flagsNow.length === 0 ? (
            <p className="text-sm text-ink-muted">None on the monitored vitals.</p>
          ) : (
            <ul className="mt-1 space-y-1 text-sm">
              {flagsNow.map((f, k) => (
                <li key={k}><span className="font-medium">{NAMES[f.measurement] ?? f.measurement}</span>{' '}
                  <span className={f.kind === 'missing' ? 'text-ink-muted' : 'text-amber'}>{f.kind}</span>: {f.detail}</li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-ink-muted">Flags mark patterns worth verifying. Abnormal values can be real physiology.</p>
        </aside>
      </section>

      <section aria-labelledby="vitals-h">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <h3 id="vitals-h" className="font-display font-semibold">Monitored vitals</h3>
          <FlagLegend />
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {VITALS.map((v) => (
            <div key={v} className="panel p-3">
              <div className="flex items-baseline justify-between">
                <h4 className="text-sm font-medium">{NAMES[v]}</h4>
                <span className="tabular text-sm">
                  <VitalReading values={timeline.vitals[v]} hours={timeline.hours} i={i} unit={UNITS[v]} />
                </span>
              </div>
              <TimeChart compact title={`${NAMES[v]} by hour`} hours={timeline.hours} height={130}
                lines={[{ key: v, label: NAMES[v], values: timeline.vitals[v], color: 'var(--color-ink-muted)' }]}
                revealTo={hour} cursor={hour} flags={byVital[v]} yFormat={(x) => x.toFixed(v === 'Temp' ? 1 : 0)} />
            </div>
          ))}
        </div>
      </section>
      <p className="text-xs text-ink-muted">{timeline.disclaimer}</p>
    </div>
  )
}

function VitalReading({ values, hours, i, unit }: { values: (number | null)[]; hours: number[]; i: number; unit: string }) {
  let k = i
  while (k >= 0 && values[k] == null) k--
  if (k < 0) return <span className="text-ink-muted">not yet measured</span>
  return (
    <>
      {num(values[k])} <span className="text-ink-muted">{unit}{k !== i ? `, last at ${hours[k]}h` : ''}</span>
    </>
  )
}

export function Legend({ items }: { items: readonly (readonly ['line' | 'dash' | 'hatch', string, string])[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
      {items.map(([kind, color, label]) => (
        <li key={label} className="flex items-center gap-1.5">
          {kind === 'hatch' ? <span className="hatch-grey inline-block h-3 w-4 rounded-sm border border-rule" />
            : <span className="inline-block w-5 border-t-2" style={{ borderColor: color, borderStyle: kind === 'dash' ? 'dashed' : 'solid' }} />}
          {label}
        </li>
      ))}
    </ul>
  )
}

function FlagLegend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
      <li className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-1 rounded-sm bg-[#56636f]" />Not measured</li>
      <li className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-1 rounded-sm bg-amber" />Stale, frozen or unusual pattern</li>
      <li>Ticks sit under each chart; hover for detail</li>
    </ul>
  )
}
