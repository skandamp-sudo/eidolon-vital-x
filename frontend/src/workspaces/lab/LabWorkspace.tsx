import { useEffect, useMemo, useRef, useState } from 'react'
import { api, ApiError } from '../../api/client'
import type { Perturbation, Scenario, Series, StabilityReport, Timeline } from '../../api/types'
import { TimeChart } from '../../charts/TimeChart'
import { NAMES, pct, reducedMotion, UNITS } from '../../lib/format'
import { Legend, ReplayBar, SourceNotice } from '../monitor/MonitorWorkspace'

type Props = { timeline: Timeline; hour: number; onHour: (h: number) => void }
const errText = (e: unknown) => (e instanceof ApiError ? e.message : 'Unexpected error.')

const KIND_NAMES: Record<string, string> = {
  dropout: 'Dropout', stale: 'Stuck value', scale: 'Miscalibration', drift: 'Drift', spike: 'Spike',
}

function describe(s: Scenario): string {
  const p = s.params
  switch (s.kind) {
    case 'dropout': case 'stale': return `${KIND_NAMES[s.kind]}, ${p.duration_hours} h from hour ${p.start_hour}`
    case 'scale': return `Reads ${p.factor < 1 ? `${Math.round((1 - p.factor) * 100)}% low` : `${Math.round((p.factor - 1) * 100)}% high`} from hour ${p.start_hour}`
    case 'drift': return `Drifts ${p.rate_per_hour > 0 ? '+' : ''}${p.rate_per_hour} ${UNITS[s.measurement] ?? ''}/h from hour ${p.start_hour}`
    case 'spike': return `×${p.factor} artefact at hour ${p.start_hour}`
  }
}

export function LabWorkspace(props: Props) {
  // fault choices persist across hours; everything derived from one hour resets with the key
  const [off, setOff] = useState<Set<string>>(new Set())
  return <LabAtHour key={`${props.timeline.patient_ref}@${props.hour}`} {...props} off={off} setOff={setOff} />
}

function LabAtHour({ timeline, hour, onHour, off, setOff }: Props & {
  off: Set<string>; setOff: React.Dispatch<React.SetStateAction<Set<string>>>
}) {
  const [panel, setPanel] = useState<Scenario[] | null>(null)
  const [panelError, setPanelError] = useState<string | null>(null)
  const [report, setReport] = useState<StabilityReport | null>(null)
  const [running, setRunning] = useState(false)
  const [runError, setRunError] = useState<string | null>(null)
  const [focus, setFocus] = useState<Scenario | null>(null)

  useEffect(() => {
    let live = true
    api.scenarios(hour).then((d) => live && setPanel(d.scenarios), (e) => live && setPanelError(errText(e)))
    return () => { live = false }
  }, [hour])

  const active = useMemo(() => (panel ?? []).filter((s) => !off.has(`${s.measurement}:${s.kind}:${s.params.factor ?? ''}`)), [panel, off])
  const key = (s: Scenario) => `${s.measurement}:${s.kind}:${s.params.factor ?? ''}`
  const measurements = [...new Set((panel ?? []).map((s) => s.measurement))]

  function toggle(s: Scenario) {
    setOff((o) => { const n = new Set(o); if (n.has(key(s))) n.delete(key(s)); else n.add(key(s)); return n })
  }

  function run() {
    setRunning(true); setRunError(null); setFocus(null)
    api.stability(timeline.model_id, timeline.patient_ref, hour,
      active.map(({ measurement, kind, params }) => ({ measurement, kind, params })))
      .then(setReport, (e) => setRunError(errText(e)))
      .finally(() => setRunning(false))
  }

  return (
    <div className="space-y-5">
      <section>
        <h2 className="font-display text-2xl font-semibold tabular">{timeline.patient_ref}</h2>
        <SourceNotice timeline={timeline} />
      </section>
      <ReplayBar timeline={timeline} hour={hour} onHour={onHour} playable={false} />

      <section className="panel p-4" aria-labelledby="scen-h">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h3 id="scen-h" className="font-display font-semibold">Simulated sensor faults at hour {hour}</h3>
            <p className="text-sm text-ink-muted">
              Each fault is applied to a copy of the record up to this hour; the recorded data is never changed.
              Fault sizes are engineering choices for sensitivity analysis, not clinically validated.
            </p>
          </div>
          <button type="button" onClick={run} disabled={running || !active.length}
            className="rounded-md bg-cyan px-4 py-2 text-sm font-semibold text-obsidian hover:bg-cyan/90 disabled:opacity-50">
            {running ? 'Checking stability…' : `Check stability (${active.length} faults)`}
          </button>
        </div>
        {panelError && <p className="mt-3 text-sm text-amber">{panelError}</p>}
        {!panel && !panelError && <p className="mt-3 text-sm text-ink-muted">Loading the fault panel…</p>}
        {panel && (
          <div className="mt-4 grid gap-x-6 gap-y-3 md:grid-cols-2 xl:grid-cols-3">
            {measurements.map((m) => (
              <fieldset key={m}>
                <legend className="text-sm font-medium">{NAMES[m] ?? m}</legend>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {panel.filter((s) => s.measurement === m).map((s) => {
                    const on = !off.has(key(s))
                    return (
                      <button key={s.id} type="button" aria-pressed={on} onClick={() => toggle(s)} title={`${describe(s)}. ${s.rationale}`}
                        className={`rounded-full border px-2.5 py-0.5 text-xs ${on ? 'border-amber/60 text-ink' : 'border-rule text-ink-muted line-through'}`}>
                        {s.kind === 'scale' ? (s.params.factor < 1 ? 'Reads low' : 'Reads high') : KIND_NAMES[s.kind]}
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            ))}
          </div>
        )}
        {runError && <p role="alert" className="mt-3 text-sm text-amber">{runError}</p>}
      </section>

      {!report && panel && !running && (
        <p className="text-sm text-ink-muted">Run the stability check to see how far these faults move the risk estimate.</p>
      )}
      {report && <Results report={report} panel={active} onFocus={setFocus} focus={focus} />}
      {focus && <Comparison key={focus.id} timeline={timeline} hour={hour} scenario={focus} />}
      <p className="text-xs text-ink-muted">{timeline.disclaimer}</p>
    </div>
  )
}

const VERDICT = {
  stable_under_tested_scenarios: {
    title: 'Stable under the tested faults',
    body: 'No tested fault moved the risk across the alert threshold or by more than the instability margin. Untested faults may still matter.',
    cls: 'border-cyan/40',
  },
  verification_recommended: {
    title: 'Verify the measurements before relying on this estimate',
    body: 'At least one simulated fault crossed the alert threshold, moved the risk by more than the instability margin, or left it unscorable.',
    cls: 'border-amber/60 hatch-amber',
  },
  risk_unavailable: {
    title: 'Risk unavailable',
    body: 'The model produced no estimate at this hour. This is not low risk.',
    cls: 'border-rule hatch-grey',
  },
} as const

function reasons(r: StabilityReport): string[] {
  const [lo, hi] = r.empirical_range
  const out: string[] = []
  if (r.crosses_threshold) out.push(`The risk falls on both sides of the alert threshold (${pct(r.threshold)}) across the tested faults.`)
  if (lo != null && hi != null && hi - lo >= r.instability_delta)
    out.push(`The risk moves by ${pct(hi - lo)}, more than the instability margin of ${pct(r.instability_delta)}.`)
  if (Object.values(r.scenario_risks).some((v) => v == null)) out.push('At least one fault left the risk unscorable.')
  return out
}

function Results({ report, panel, onFocus, focus }: {
  report: StabilityReport; panel: Scenario[]; onFocus: (s: Scenario) => void; focus: Scenario | null
}) {
  const v = VERDICT[report.verdict]
  const base = report.baseline_risk
  const rows = panel.map((s) => {
    const r = report.scenario_risks[s.id] ?? null
    return { s, r, d: r == null || base == null ? null : r - base }
  }).sort((a, b) => Math.abs(b.d ?? 1) - Math.abs(a.d ?? 1))

  return (
    <>
      <section className={`rounded-lg border p-4 ${v.cls}`} aria-live="polite">
        <h3 className="font-display text-xl font-semibold">{v.title}</h3>
        {report.verdict === 'verification_recommended' ? (
          <ul className="mt-1 list-disc pl-5 text-sm">
            {reasons(report).map((r) => <li key={r}>{r}</li>)}
          </ul>
        ) : (
          <p className="mt-1 max-w-[70ch] text-sm text-ink-muted">{v.body}</p>
        )}
      </section>
      {base != null && (
        <section className="grid gap-4 xl:grid-cols-[3fr_2fr]">
          <div className="panel p-4">
            <h3 className="font-display font-semibold">Risk range across tested faults</h3>
            <RangeRuler report={report} />
            <p className="mt-2 text-xs text-ink-muted">{report.range_note} Instability margin {pct(report.instability_delta)}, {report.policy_source}.</p>
          </div>
          <div className="panel p-4">
            <h3 className="font-display font-semibold">Which measurement matters most</h3>
            <p className="text-xs text-ink-muted">Largest risk shift any fault on that measurement caused.</p>
            <Sensitivity ranking={report.measurement_ranking} delta={report.instability_delta} />
          </div>
        </section>
      )}
      <section className="panel overflow-x-auto p-4">
        <h3 className="font-display font-semibold">Fault by fault</h3>
        <table className="mt-2 w-full min-w-[640px] text-sm">
          <thead className="text-left text-xs text-ink-muted">
            <tr><th className="py-1 font-normal">Measurement</th><th className="font-normal">Simulated fault</th>
              <th className="text-right font-normal">Risk</th><th className="text-right font-normal">Shift</th><th /></tr>
          </thead>
          <tbody>
            {rows.map(({ s, r, d }) => (
              <tr key={s.id} className={`border-t border-rule ${focus?.id === s.id ? 'bg-graphite-2' : ''}`}>
                <td className="py-1.5">{NAMES[s.measurement] ?? s.measurement}</td>
                <td title={s.rationale}>{describe(s)}</td>
                <td className="tabular text-right">{pct(r)}</td>
                <td className={`tabular text-right ${d != null && Math.abs(d) >= report.instability_delta ? 'text-amber' : ''}`}>
                  {d == null ? 'unscorable' : `${d >= 0 ? '+' : '−'}${pct(Math.abs(d))}`}
                </td>
                <td className="text-right">
                  <button type="button" onClick={() => onFocus(s)} className="rounded px-2 py-0.5 text-xs text-cyan hover:bg-cyan/10">
                    Compare
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}

/** The empirical range as an amber bracket on a risk ruler, with the baseline and threshold. */
function RangeRuler({ report }: { report: StabilityReport }) {
  const [lo, hi] = report.empirical_range
  const base = report.baseline_risk ?? 0
  const pts = Object.values(report.scenario_risks).filter((r): r is number => r != null)
  const max = Math.max(hi ?? 0, report.threshold, base) * 1.25 || 1
  const x = (v: number) => `${(v / max) * 100}%`
  return (
    <div className="mt-6 mb-2">
      <div className="relative h-16" role="img"
        aria-label={`Baseline risk ${pct(base)}; across faults from ${pct(lo)} to ${pct(hi)}; threshold ${pct(report.threshold)}`}>
        <div className="absolute inset-x-0 top-8 h-px bg-rule" />
        {lo != null && hi != null && (
          <div className="hatch-amber absolute top-5 h-6 rounded border border-amber/70"
            style={{ left: x(lo), width: `max(2px, calc(${x(hi)} - ${x(lo)}))` }} />
        )}
        {pts.map((p, k) => (
          <span key={k} className="absolute top-[29px] h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-amber-mark" style={{ left: x(p) }} />
        ))}
        <div className="absolute top-1 bottom-0 border-l border-dashed border-ink-muted" style={{ left: x(report.threshold) }}>
          <span className="absolute -top-0.5 left-1 whitespace-nowrap text-xs text-ink-muted">threshold {pct(report.threshold)}</span>
        </div>
        <span className="absolute top-[26px] h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-graphite bg-cyan-mark" style={{ left: x(base) }} />
        <span className="tabular absolute top-11 -translate-x-1/2 whitespace-nowrap text-xs" style={{ left: x(base) }}>baseline {pct(base)}</span>
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
        <div><dt className="text-xs text-ink-muted">Lowest</dt><dd className="tabular">{pct(lo)}</dd></div>
        <div><dt className="text-xs text-ink-muted">Baseline</dt><dd className="tabular">{pct(base)}</dd></div>
        <div><dt className="text-xs text-ink-muted">Highest</dt><dd className="tabular">{pct(hi)}</dd></div>
      </dl>
    </div>
  )
}

function Sensitivity({ ranking, delta }: { ranking: [string, number][]; delta: number }) {
  const max = Math.max(delta * 1.2, ...ranking.map(([, d]) => d)) || 1
  return (
    <ul className="mt-3 space-y-2">
      {ranking.map(([m, d]) => (
        <li key={m} className="grid grid-cols-[96px_1fr_64px] items-center gap-2 text-sm">
          <span>{NAMES[m] ?? m}</span>
          <span className="relative h-3 rounded-sm bg-graphite-2">
            <span className={`absolute inset-y-0 left-0 rounded-sm ${d >= delta ? 'bg-amber-mark' : 'bg-cyan-mark'}`}
              style={{ width: `${(d / max) * 100}%` }} />
            <span className="absolute -inset-y-1 border-l border-dashed border-ink-muted" style={{ left: `${(delta / max) * 100}%` }}
              title="Instability margin" />
          </span>
          <span className="tabular text-right">{pct(d)}</span>
        </li>
      ))}
      <li className="text-xs text-ink-muted">Dashed line: instability margin {pct(delta)}. Amber bars exceed it.</li>
    </ul>
  )
}

/** The faulted series only where it differs from the record (plus the point before each
 *  divergence, so the dashed line visibly leaves the recorded one). */
function divergent(b: Series, p: Series): Series {
  const diff = p.map((v, i) => v !== b[i])
  return p.map((v, i) => (diff[i] || diff[i + 1] ? v : null))
}

function Comparison({ timeline, hour, scenario }: { timeline: Timeline; hour: number; scenario: Scenario }) {
  const [data, setData] = useState<Perturbation | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    api.perturb(timeline.model_id, timeline.patient_ref, hour,
      { measurement: scenario.measurement, kind: scenario.kind, params: scenario.params })
      .then((d) => live && setData(d), (e) => live && setError(errText(e)))
    return () => { live = false }
  }, [timeline, hour, scenario])

  const ref = useRef<HTMLElement>(null)
  useEffect(() => { ref.current?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' }) }, [])
  const m = scenario.measurement
  return (
    <section ref={ref} className="panel p-4" aria-labelledby="cmp-h">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="cmp-h" className="font-display font-semibold">{NAMES[m] ?? m}: {describe(scenario).toLowerCase()}</h3>
        <Legend items={[['line', 'var(--color-cyan-mark)', 'Recorded'], ['dash', 'var(--color-amber-mark)', 'With simulated fault']]} />
      </div>
      <p className="text-xs text-ink-muted">
        {scenario.rationale}. Simulated on a copy of the record; amber ticks mark integrity flags the fault introduced.
      </p>
      {error && <p className="mt-2 text-sm text-amber">{error}</p>}
      {!data && !error && <div className="mt-3 h-48 animate-pulse rounded bg-graphite-2" />}
      {data && (
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <div>
            <h4 className="text-sm font-medium">Model risk</h4>
            <TimeChart title="Risk with and without the simulated fault" hours={data.hours} height={200} yFormat={(v) => pct(v)}
              threshold={{ value: timeline.policy.threshold, label: 'threshold' }}
              lines={[
                { key: 'b', label: 'Recorded', values: data.baseline_risk, color: 'var(--color-cyan-mark)' },
                { key: 'p', label: 'With fault', values: divergent(data.baseline_risk, data.perturbed_risk), color: 'var(--color-amber-mark)', dashed: true },
              ]} />
          </div>
          <div>
            <h4 className="text-sm font-medium">{NAMES[m] ?? m} ({UNITS[m] ?? ''})</h4>
            <TimeChart title={`${m} with and without the simulated fault`} hours={data.hours} height={200}
              flags={data.simulated_flags} yFormat={(v) => v.toFixed(0)}
              lines={[
                { key: 'b', label: 'Recorded', values: data.baseline_values, color: 'var(--color-cyan-mark)' },
                { key: 'p', label: 'With fault', values: divergent(data.baseline_values, data.perturbed_values), color: 'var(--color-amber-mark)', dashed: true },
              ]} />
          </div>
        </div>
      )}
    </section>
  )
}
