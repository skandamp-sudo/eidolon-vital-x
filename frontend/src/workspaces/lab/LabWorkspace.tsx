import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import {snapshot} from '../../state/investigation'
import {PinBoard} from './PinBoard'
import {VITALS} from '../../api/types'
import { api, localResearch } from '../../api/client'
import { ResearchLab } from './ResearchLab'
import type { FaultKind, Perturbation, Scenario, ScenarioPanel, Series, StabilityReport, Timeline } from '../../api/types'
import { TimeChart, type Line } from '../../charts/TimeChart'
import { PatientPicker } from '../../components/shell/PatientDrawer'
import { Button, Icon, LoadError, Notice, Pill, Section, Segmented, Skeleton } from '../../components/ui/kit'
import { indexAt, NAMES, pct, reducedMotion, UNITS } from '../../lib/format'
import { useApp } from '../../state/context'
import { errorOf, useLoad, type Load } from '../../state/load'
import { ReplayControls, SourceNotice } from '../monitor/MonitorWorkspace'
import { useTimeline } from '../monitor/timeline'

import { SignatureExperiment } from './SignatureExperiment'
import { crossing } from './scenarioView'
import './universe.css'

const RiskUniverse = lazy(() => import('./RiskUniverse'))
type LabMode = 'signature' | 'universe' | 'designer' | 'research'

type Params = Record<string, number>
type Fault = { measurement: string; kind: FaultKind; params: Params }

const KINDS: { value: FaultKind; label: string; help: string }[] = [
  { value: 'dropout', label: 'Dropout', help: 'The sensor stops reporting for a while.' },
  { value: 'stale', label: 'Stuck', help: 'The sensor keeps repeating its last reading.' },
  { value: 'scale', label: 'Miscalibrated', help: 'Every reading is off by a fixed proportion.' },
  { value: 'drift', label: 'Drift', help: 'Readings creep away from the truth a little more each hour.' },
  { value: 'spike', label: 'Spike', help: 'A single implausible reading, as from motion artefact.' },
]

const PARAM_UI: Record<string, { label: string; step: number; fmt: (v: number, m: string) => string }> = {
  start_hour: { label: 'Fault starts at hour', step: 1, fmt: (v) => `hour ${v}` },
  duration_hours: { label: 'Lasts', step: 1, fmt: (v) => `${v} h` },
  factor: { label: 'Reading multiplied by', step: 0.05, fmt: (v) => `×${v.toFixed(2)} (${v < 1 ? `${Math.round((1 - v) * 100)}% low` : v > 1 ? `${Math.round((v - 1) * 100)}% high` : 'unchanged'})` },
  rate_per_hour: { label: 'Drift per hour', step: 0.5, fmt: (v, m) => `${v > 0 ? '+' : ''}${v} ${UNITS[m] ?? 'units'}/h` },
}

function defaults(kind: FaultKind, hour: number): Params {
  const start = Math.max(1, hour - 5)
  switch (kind) {
    case 'dropout': case 'stale': return { start_hour: start, duration_hours: 6 }
    case 'scale': return { start_hour: start, factor: 0.8 }
    case 'drift': return { start_hour: start, rate_per_hour: 2 }
    case 'spike': return { start_hour: hour, factor: 1.5 }
  }
}

function describe(s: { kind: FaultKind; params: Params; measurement: string }): string {
  const p = s.params
  switch (s.kind) {
    case 'dropout': return `No readings for ${p.duration_hours} h from hour ${p.start_hour}`
    case 'stale': return `Stuck for ${p.duration_hours} h from hour ${p.start_hour}`
    case 'scale': return `Reads ${p.factor < 1 ? `${Math.round((1 - p.factor) * 100)}% low` : `${Math.round((p.factor - 1) * 100)}% high`} from hour ${p.start_hour}`
    case 'drift': return `Drifts ${p.rate_per_hour > 0 ? '+' : ''}${p.rate_per_hour} ${UNITS[s.measurement] ?? ''}/h from hour ${p.start_hour}`
    case 'spike': return `Single ×${p.factor} reading at hour ${p.start_hour}`
  }
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)

type LabProps = { presentation?: 'signature' | 'universe'; paused?: boolean }
export function LabWorkspace(props: LabProps) {
  return <LabConsole key={props.presentation ?? 'standalone'} {...props}/>
}

function LabConsole({ presentation, paused = false }: LabProps) {
  const { tl, fallback } = useTimeline()
  const { hour, selected, select, setHour,setPlaying,setMeasurement,setFamily } = useApp()
  const [mode, setMode] = useState<LabMode>(presentation ?? 'universe')
  const [preset, setPreset] = useState(Boolean(presentation))

  if (preset && selected === 'SYN-002' && tl?.patient_ref === 'SYN-002' && hour === 48) setPreset(false)
  useEffect(() => {
    if (!preset) return
    setPlaying(false);setMeasurement('Temp');setFamily('Under-read')
    if (selected !== 'SYN-002') select('SYN-002')
    else if (tl?.patient_ref === 'SYN-002' && hour !== 48) setHour(48)
  }, [preset, select, selected, setHour,setPlaying,setMeasurement,setFamily, tl, hour])

  const open = (next: LabMode) => {
    setMode(next)
    setPreset(next === 'signature')
  }

  return <div className="space-y-4">
    {!presentation && <div className="vx-lab-tabs" role="group" aria-label="Lab experiments">
      {([{value:'universe',label:'Risk universe'},{value:'signature',label:'Signature experiment'},{value:'designer',label:'Fault designer'}] as const).map(item=><Button key={item.value} variant={mode===item.value?'primary':'quiet'} pressed={mode===item.value} onClick={()=>open(item.value)}>{item.label}</Button>)}
      {localResearch && <Button variant={mode==='research'?'primary':'quiet'} pressed={mode==='research'} onClick={()=>open('research')}>Measurement sensitivity</Button>}
    </div>}
    {!presentation && mode !== 'signature' && <PatientPicker />}
    {!tl ? fallback : preset ? <p role="status">Loading the synthetic experiment…</p> :
      mode==='signature' && tl.patient_ref==='SYN-002' ? <SignatureExperiment paused={paused} key={tl.model_id} tl={tl} reveal={()=>{setHour(48);setMeasurement('Temp');setFamily('Under-read');setMode('universe')}} /> :
      mode==='research' ? <><ReplayControls tl={tl} playable={false}/><ResearchLab key={tl.patient_ref+'@'+hour} tl={tl} hour={hour}/></> :
      mode==='designer' ? <Designer key={tl.patient_ref} tl={tl} explore={()=>open('universe')}/> :
      <Suspense fallback={<Skeleton className="h-72"/>}><RiskUniverse key={tl.model_id+'@'+tl.patient_ref} tl={tl} paused={paused}/></Suspense>}
  </div>
}

function Designer({ tl,explore }: { tl: Timeline; explore:()=>void }) {
  const { hour } = useApp()
  const [panel, retryPanel] = useLoad(signal => api.scenarios(hour,signal), [hour], 200)
  return <LabView tl={tl} panel={panel} retryPanel={retryPanel} explore={explore}/>
}

function LabView({ tl, panel, retryPanel, explore }: { tl: Timeline; panel: Load<ScenarioPanel>; retryPanel:()=>void; explore:()=>void }) {
  const { hour } = useApp()
  const {measurement,setMeasurement}=useApp()
  const [config, setConfig] = useState<Fault>(() => ({ measurement, kind: 'stale', params: defaults('stale', hour) }))

  const fault=VITALS.some(v=>v===config.measurement)?{...config,measurement}:config
  const setFault=(f:Fault)=>{if(VITALS.some(v=>v===f.measurement))setMeasurement(f.measurement as typeof measurement);setConfig(f)}
  return (
    <div className="space-y-8">
      <SourceNotice tl={tl} />
      <TwoQuestions />
      <ReplayControls tl={tl} playable={false} />
      {panel.state === 'loading' && <Skeleton className="h-72" />}
      {panel.state === 'error' && <LoadError message={panel.message} status={panel.status} onRetry={retryPanel} />}
      {panel.state === 'ready' && panel.data.hour !== hour && <Skeleton className="h-72" />}
      {panel.state === 'ready' && panel.data.hour === hour && (
        // results belong to one patient and hour; the designed fault persists across them
        <LabAtHour key={`${tl.patient_ref}@${hour}`} tl={tl} hour={hour} panel={panel.data} explore={explore} fault={fault} setFault={setFault} />
      )}
      <p className="t-small">{tl.disclaimer}</p>
    </div>
  )
}

function TwoQuestions() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="rounded-xl border border-line bg-surface p-5">
        <p className="t-label">The prediction</p>
        <p className="t-heading mt-1">How likely is sepsis, according to the model?</p>
        <p className="t-small mt-2 text-[0.9375rem]">A probability computed from the measurements recorded so far. Shown in Monitor.</p>
      </div>
      <div className="rounded-xl border border-teal/40 bg-teal-wash p-5">
        <p className="t-label text-teal-ink">Its reliability, tested here</p>
        <p className="t-heading mt-1">Would that estimate change if a sensor were failing?</p>
        <p className="mt-2 text-[0.9375rem] text-ink-muted">
          We copy the record, break one measurement on purpose, and ask the model again. The recorded data is never changed.
          A stable estimate is not a safe patient: it only means the number did not move under the faults we tried.
        </p>
      </div>
    </div>
  )
}

type Single = { fault: Fault; perturb: Perturbation; report: StabilityReport }

function LabAtHour({ tl, hour, panel, fault, setFault, explore }: {
  tl: Timeline; hour: number; panel: ScenarioPanel; fault: Fault; setFault: (f: Fault) => void; explore:()=>void
}) {
  const [single, setSingle] = useState<Load<Single> | null>(null)
  const [sweep, setSweep] = useState<Load<StabilityReport> | null>(null)
  const {pins,pin,setLatest}=useApp()
  const [animation,setAnimation]=useState(0),[message,setMessage]=useState('')
  const active=useRef<AbortController|null>(null),bulk=useRef<AbortController|null>(null)
  useEffect(()=>()=>{active.current?.abort();bulk.current?.abort()},[])
  const resultRef = useRef<HTMLDivElement>(null)

  // a fault must start at or before the hour being assessed to influence it
  const effective: Fault = useMemo(() => {
    const b = panel.bounds[fault.kind]
    const params: Params = {}
    for (const [k, [lo, hi]] of Object.entries(b)) {
      const v = fault.params[k] ?? defaults(fault.kind, hour)[k]
      params[k] = k === 'start_hour' ? clamp(v, lo, Math.min(hi, hour)) : clamp(v, lo, hi)
    }
    return { ...fault, params }
  }, [fault, panel.bounds, hour])

  function simulate(f: Fault = effective) {
    active.current?.abort();const controller=new AbortController();active.current=controller
    setSingle({ state: 'loading' })
    Promise.all([
      api.perturb(tl.model_id, tl.patient_ref, hour, f,controller.signal),
      api.stability(tl.model_id, tl.patient_ref, hour, [f],controller.signal),
    ]).then(([perturb, report]) => {
      if(controller.signal.aborted)return
      if([report,perturb].some(r=>r.model_id!==tl.model_id||r.patient_ref!==tl.patient_ref||r.hour!==hour)||!Object.hasOwn(report.scenario_risks,perturb.scenario_id))throw Error('Fault result identity mismatch')
      setLatest(snapshot(perturb,report,describe(f)))
      setSingle({ state: 'ready', data: { fault: f, perturb, report } })
    }).catch(e=>{if(!controller.signal.aborted)setSingle(errorOf(e));controller.abort()})
  }

  function inspect(s: Scenario) {
    const f = { measurement: s.measurement, kind: s.kind, params: s.params }
    setFault(f)
    simulate(f)
    resultRef.current?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })
  }

  function runSweep() {
    bulk.current?.abort();const controller=new AbortController();bulk.current=controller
    setSweep({ state: 'loading' })
    api.stability(tl.model_id, tl.patient_ref, hour, panel.scenarios.map(({ measurement, kind, params }) => ({ measurement, kind, params })),controller.signal)
      .then(data => {
        if (controller.signal.aborted) return
        if (data.model_id !== tl.model_id || data.patient_ref !== tl.patient_ref || data.hour !== hour ||
            !panel.scenarios.every(scenario => Object.hasOwn(data.scenario_risks, scenario.id))) {
          throw Error('Fault panel does not match the selected experiment')
        }
        setSweep({state:'ready',data})
      }).catch(e => { if (!controller.signal.aborted) setSweep(errorOf(e)) })
  }

  const vitals = panel.measurements.filter((m) => m in NAMES)
  const others = panel.measurements.filter((m) => !(m in NAMES))

  return (
    <>
      <Section id="design-h" title={`Design a sensor fault at hour ${hour}`}
        description="Choose a measurement and how its sensor fails. Every control is limited to what the simulator accepts.">
        <div className="surface grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="space-y-5">
            <label className="block">
              <span className="t-label">Measurement</span>
              <select value={fault.measurement} onChange={(e) => setFault({ ...fault, measurement: e.target.value })}
                className="mt-1 block min-h-11 w-full rounded-lg border border-line-strong bg-surface px-3 text-[0.9375rem]">
                <optgroup label="Monitored vital signs">{vitals.map((m) => <option key={m} value={m}>{NAMES[m]}</option>)}</optgroup>
                {others.length > 0 && <optgroup label="Other measurements">{others.map((m) => <option key={m} value={m}>{m}</option>)}</optgroup>}
              </select>
            </label>
            <div>
              <p className="t-label mb-1">How the sensor fails</p>
              <Segmented label="Fault type" value={fault.kind} options={KINDS.map(({ value, label }) => ({ value, label }))}
                onChange={(k) => setFault({ ...fault, kind: k, params: defaults(k, hour) })} />
              <p className="t-small mt-2 text-[0.9375rem]">{KINDS.find((k) => k.value === fault.kind)?.help}</p>
            </div>
          </div>
          <div className="space-y-5">
            {Object.entries(panel.bounds[fault.kind]).map(([k, [lo, hi]]) => {
              const ui = PARAM_UI[k] ?? { label: k, step: 1, fmt: (v: number) => String(v) }
              const max = k === 'start_hour' ? Math.min(hi, hour) : hi
              const v = effective.params[k]
              return (
                <label key={k} className="block">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="t-label">{ui.label}</span>
                    <span className="t-figure text-[1.0625rem]">{ui.fmt(v, fault.measurement)}</span>
                  </span>
                  <input type="range" min={lo} max={max} step={ui.step} value={v} disabled={lo === max}
                    onChange={(e) => setFault({ ...fault, params: { ...effective.params, [k]: Number(e.target.value) } })}
                    className="mt-2 w-full accent-[var(--teal)]" aria-valuetext={ui.fmt(v, fault.measurement)} />
                  <span className="t-small flex justify-between"><span>{ui.fmt(lo, fault.measurement).split(' (')[0]}</span><span>{ui.fmt(max, fault.measurement).split(' (')[0]}</span></span>
                </label>
              )
            })}
            <p className="syn-config"><b>{effective.measurement}</b> · {describe(effective)}</p>
            <button className="syn-button" onClick={async()=>{try{await navigator.clipboard.writeText(JSON.stringify({model_id:tl.model_id,patient_ref:tl.patient_ref,hour,scenario:effective},null,2));setMessage('Configuration copied')}catch{setMessage('Clipboard unavailable. '+JSON.stringify(effective))}}}>Copy experiment configuration</button>
            <button className="syn-button" onClick={()=>{active.current?.abort();bulk.current?.abort();setSingle(null);setSweep(null);setMessage('');setFault({measurement:fault.measurement,kind:'stale',params:defaults('stale',hour)})}}>Reset experiment</button>
            {message && <p role="status">{message}</p>}
            <div className="flex flex-wrap gap-2 pt-1">
              <Button variant="primary" onClick={() => simulate()} disabled={single?.state === 'loading'}>
                <Icon name="flask" className="h-4 w-4" />{single?.state === 'loading' ? 'Simulating…' : 'Simulate this fault'}
              </Button>

            </div>
          </div>
        </div>
      </Section>

      {single?.state==='ready' && <p className="t-small">Last executed · {single.data.fault.measurement} · {describe(single.data.fault)} · Hour {hour}</p>}
      <div ref={resultRef} className="scroll-mt-24">
        {single == null && (
          <div className="rounded-xl border border-dashed border-line-strong p-8 text-center">
            <p className="t-heading">No fault simulated yet</p>
            <p className="t-small mx-auto mt-1 max-w-md text-[0.9375rem]">Pick a fault above and select “Simulate this fault” to compare the recorded estimate with the faulted one.</p>
          </div>
        )}
        {single?.state === 'error' && <Notice tone="alert" title="The simulation did not run">{single.message}</Notice>}
        {single?.state==='ready' && <div className="syn-actions"><Button disabled={pins.filter(p=>p.model===tl.model_id&&p.hour===hour&&p.patient===tl.patient_ref).length>=3} onClick={()=>pin(snapshot(single.data.perturb,single.data.report,describe(single.data.fault)))}>Pin result</Button>
          <Button onClick={()=>setAnimation(n=>n+1)}>Replay result reveal</Button><Button onClick={explore}>Explore all scenarios</Button></div>}
        {single?.state==='loading' && <p role="status">Scoring the selected transformation…</p>}
        {single?.state==='ready' && <div className="syn-reveal" key={animation}><SingleResult tl={tl} hour={hour} load={single} /></div>}
        <PinBoard tl={tl} hour={hour}/>
      </div>

      <Section id="sweep-h" title="Standard stress test"
        description={`${panel.scenarios.length} predefined faults across the monitored vitals, each applied on its own. ${panel.note}`}
        actions={<Button onClick={runSweep} disabled={sweep?.state === 'loading'}>
          <Icon name={sweep ? 'reset' : 'play'} className="h-4 w-4" />{sweep?.state === 'loading' ? 'Running…' : sweep ? 'Run again' : `Run all ${panel.scenarios.length} faults`}
        </Button>}>
        {sweep == null && <p className="t-small text-[0.9375rem]">Runs every fault in the panel at hour {hour} and summarizes how far the estimate moves.</p>}
        {sweep?.state === 'loading' && <Skeleton className="h-64" />}
        {sweep?.state === 'error' && <Notice tone="alert" title="The stress test did not run">{sweep.message}</Notice>}
        {sweep?.state === 'ready' && <SweepResult report={sweep.data} panel={panel.scenarios} onInspect={inspect} />}
      </Section>
    </>
  )
}

/** The faulted series only where it differs from the record (plus the point before each divergence). */
function divergent(b: Series, p: Series): Series {
  const diff = p.map((v, i) => v !== b[i])
  return p.map((v, i) => (diff[i] || diff[i + 1] ? v : null))
}

function SingleResult({ tl, hour, load }: { tl: Timeline; hour: number; load: Load<Single> }) {
  // keep the last result on screen while the next one loads, so charts tween between them
  const [shown, setShown] = useState<Single | null>(load.state === 'ready' ? load.data : null)
  if (load.state === 'ready' && load.data !== shown) setShown(load.data)
  if (!shown) return <Skeleton className="h-96" />
  const { fault, perturb, report } = shown
  const t = report.threshold
  const i = indexAt(perturb.hours, hour)
  const base = report.baseline_risk
  const faulted = report.scenario_risks[perturb.scenario_id] ?? (i >= 0 ? perturb.perturbed_risk[i] : null)
  const delta = base != null && faulted != null ? faulted - base : null
  const m = fault.measurement
  return (
    <section className={`surface p-5 sm:p-6 ${load.state === 'loading' ? 'opacity-70' : ''}`} aria-labelledby="single-h" aria-busy={load.state === 'loading'}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="single-h" className="t-heading">{NAMES[m] ?? m}: {describe(fault).toLowerCase()}</h2>
        <Pill tone="amber">Simulated fault</Pill>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
        <div>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3" aria-live="polite">
            <div><dt className="t-label">Recorded data</dt><dd className="t-figure text-[2.25rem] leading-tight">{pct(base)}</dd></div>
            <div><dt className="t-label">With the fault</dt><dd className={`t-figure text-[2.25rem] leading-tight ${faulted != null && faulted >= t ? 'text-alert' : ''}`}>{pct(faulted)}</dd></div>
            <div className="col-span-2 sm:col-span-1"><dt className="t-label">Change</dt>
              <dd className={`t-figure text-[2.25rem] leading-tight ${delta != null && Math.abs(delta) >= report.instability_delta ? 'text-amber-ink' : ''}`}>
                {delta == null ? '—' : `${delta >= 0 ? '+' : '−'}${pct(Math.abs(delta))}`}
              </dd></div>
          </dl>
          <RiskRuler base={base} values={faulted == null ? [] : [faulted]} threshold={t} label="with fault" />
          <Verdict report={report} single />
        </div>
        <ComparisonCharts tl={tl} hour={hour} p={perturb} />
      </div>
      <p className="t-small mt-4">Simulated on a copy of the record. Amber ticks describe the simulated fault, not anything found in the recorded measurements.</p>
    </section>
  )
}

function ComparisonCharts({ tl, hour, p }: { tl: Timeline; hour: number; p: Perturbation }) {
  const m = p.measurement
  const riskLines = useMemo<Line[]>(() => [
    { key: 'b', label: 'Recorded', values: p.baseline_risk, color: 'var(--teal-mark)', width: 2.5 },
    { key: 'p', label: 'With fault', values: divergent(p.baseline_risk, p.perturbed_risk), color: 'var(--amber-mark)', dashed: true, width: 2.5 },
  ], [p])
  const valueLines = useMemo<Line[]>(() => [
    { key: 'b', label: 'Recorded', values: p.baseline_values, color: 'var(--ink-muted)', width: 1.75 },
    { key: 'p', label: 'With fault', values: divergent(p.baseline_values, p.perturbed_values), color: 'var(--amber-mark)', dashed: true, width: 2 },
  ], [p])
  return (
    <div className="min-w-0 space-y-4">
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] text-ink-muted">
        <li className="flex items-center gap-1.5"><span className="inline-block w-5 border-t-[2.5px] border-teal-mark" />Recorded</li>
        <li className="flex items-center gap-1.5"><span className="inline-block w-5 border-t-[2.5px] border-dashed border-amber-mark" />With simulated fault</li>
        <li className="flex items-center gap-1.5"><span className="inline-block w-5 border-t-2 border-dashed border-alert" />Threshold</li>
      </ul>
      <div>
        <h3 className="font-semibold">Model risk</h3>
        <TimeChart animate title={`Risk with and without the simulated fault up to hour ${hour}`} hours={p.hours} height={170}
          yFormat={(v) => pct(v, 1)} threshold={{ value: tl.policy.threshold, label: 'threshold' }} lines={riskLines} cursor={hour} />
      </div>
      <div>
        <h3 className="font-semibold">{NAMES[m] ?? m} <span className="t-small font-normal">{UNITS[m] ?? ''}</span></h3>
        <TimeChart animate compact title={`${NAMES[m] ?? m} with and without the simulated fault`} hours={p.hours} height={140}
          flags={p.simulated_flags} yFormat={(v) => v.toFixed(m === 'Temp' ? 1 : 0)} lines={valueLines} cursor={hour} />
      </div>
    </div>
  )
}

/** Baseline, fault outcomes and the threshold on one risk scale. Markers glide to new values. */
function RiskRuler({ base, values, threshold, range, label }: {
  base: number | null; values: number[]; threshold: number; range?: [number | null, number | null]; label: string
}) {
  const hi = Math.max(threshold, base ?? 0, ...values, range?.[1] ?? 0)
  const max = hi * 1.2 || 1
  const x = (v: number) => `${(v / max) * 100}%`
  const desc = `Recorded risk ${pct(base)}, ${label} ${values.length === 1 ? pct(values[0]) : `from ${pct(range?.[0])} to ${pct(range?.[1])}`}, threshold ${pct(threshold)}`
  return (
    <div className="mt-6 mb-2" role="img" aria-label={desc}>
      <div className="relative mx-2 h-20">
        <div className="absolute inset-x-0 top-9 h-1.5 rounded-full bg-sunken" />
        <div className="absolute top-9 h-1.5 rounded-r-full bg-alert-wash" style={{ left: x(threshold), right: 0 }} />
        {range && range[0] != null && range[1] != null && (
          <div className="hatch-amber absolute top-6 h-7 rounded-md border border-amber-mark transition-all duration-500"
            style={{ left: x(range[0]), width: `max(3px, calc(${x(range[1])} - ${x(range[0])}))` }} />
        )}
        {values.map((v, k) => (
          <span key={values.length === 1 ? 'one' : k} className="absolute top-[31px] h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-2 border-surface bg-amber-mark transition-all duration-500"
            style={{ left: x(v) }} />
        ))}
        <div className="absolute top-0 bottom-3 border-l-2 border-dashed border-alert" style={{ left: x(threshold) }}>
          <span className="absolute -top-0.5 left-1.5 whitespace-nowrap text-[0.8125rem] text-alert">threshold {pct(threshold)}</span>
        </div>
        {base != null && (
          <>
            <span className="absolute top-[29px] h-[18px] w-[18px] -translate-x-1/2 rounded-full border-[3px] border-surface bg-teal-mark" style={{ left: x(base) }} />
            <span className="tabular absolute top-14 -translate-x-1/2 whitespace-nowrap text-[0.8125rem]" style={{ left: `clamp(2.5rem, ${x(base)}, calc(100% - 2.5rem))` }}>recorded {pct(base)}</span>
          </>
        )}
      </div>
    </div>
  )
}

const VERDICT = {
  stable_under_tested_scenarios: { tone: 'teal' as const, title: 'Estimate held under the tested fault', many: 'Estimate held under every tested fault' },
  verification_recommended: { tone: 'amber' as const, title: 'Verify this measurement before relying on the estimate', many: 'Verify the measurements before relying on this estimate' },
  risk_unavailable: { tone: 'neutral' as const, title: 'Risk unavailable', many: 'Risk unavailable' },
}

function reasons(r: StabilityReport): string[] {
  const [lo, hi] = r.empirical_range
  const out: string[] = []
  if (r.crosses_threshold) out.push(`The estimate lands on both sides of the alert threshold (${pct(r.threshold)}), so the fault could change whether an alert is raised.`)
  const spread = lo != null && hi != null && r.baseline_risk != null ? Math.max(hi, r.baseline_risk) - Math.min(lo, r.baseline_risk) : null
  if (spread != null && spread >= r.instability_delta)
    out.push(`The estimate moves by up to ${pct(spread)}, more than the instability margin of ${pct(r.instability_delta)} (the 95th percentile of normal hour-to-hour change).`)
  if (Object.values(r.scenario_risks).some((v) => v == null)) out.push('At least one fault left the model unable to produce an estimate.')
  return out
}

function Verdict({ report, single = false }: { report: StabilityReport; single?: boolean }) {
  const v = VERDICT[report.verdict]
  const cls = { teal: 'border-teal/40 bg-teal-wash', amber: 'border-amber/60 bg-amber-wash', neutral: 'border-line hatch-grey' }[v.tone]
  const why = reasons(report)
  return (
    <div className={`mt-4 rounded-xl border p-4 ${cls}`} aria-live="polite">
      <p className="flex items-center gap-2 font-semibold">
        <Icon name={v.tone === 'teal' ? 'check' : 'alert'} className="h-5 w-5 shrink-0" />{single ? v.title : v.many}
      </p>
      {report.verdict === 'verification_recommended' && <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.9375rem]">{why.map((r) => <li key={r}>{r}</li>)}</ul>}
      {report.verdict === 'stable_under_tested_scenarios' && (
        <p className="mt-1 text-[0.9375rem]">
          The estimate stayed on the same side of the alert threshold and moved less than the instability margin ({pct(report.instability_delta)}).
          This says nothing about faults that were not tested, and nothing about whether the patient is safe.
        </p>
      )}
      {report.verdict === 'risk_unavailable' && <p className="mt-1 text-[0.9375rem]">The model produced no estimate at this hour. This is not low risk.</p>}
    </div>
  )
}

function SweepResult({ report, panel, onInspect }: { report: StabilityReport; panel: Scenario[]; onInspect: (s: Scenario) => void }) {
  const [all, setAll] = useState(false)
  const base = report.baseline_risk
  const crosses = (r: number | null) => crossing(r, report)
  const rows = panel.map((s) => {
    const r = report.scenario_risks[s.id] ?? null
    return { s, r, d: r == null || base == null ? null : r - base }
  }).sort((a, b) => (b.d == null ? Infinity : Math.abs(b.d)) - (a.d == null ? Infinity : Math.abs(a.d)))
  const pts = Object.values(report.scenario_risks).filter((r): r is number => r != null)
  return (
    <div className="space-y-6 fade-in">
      <Verdict report={report} />
      {base != null && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="surface p-5">
            <h3 className="font-semibold">Where the estimate landed across all faults</h3>
            <RiskRuler base={base} values={pts} threshold={report.threshold} range={report.empirical_range} label="faulted estimates" />
            <dl className="grid grid-cols-3 gap-2">
              <div><dt className="t-label">Lowest</dt><dd className="t-figure text-lg">{pct(report.empirical_range[0])}</dd></div>
              <div><dt className="t-label">Recorded</dt><dd className="t-figure text-lg">{pct(base)}</dd></div>
              <div><dt className="t-label">Highest</dt><dd className="t-figure text-lg">{pct(report.empirical_range[1])}</dd></div>
            </dl>
            <p className="t-small mt-3">
              The hatched band is the empirical range: the lowest to highest estimate across these specific faults.
              It is not a confidence interval and carries no probability.
            </p>
          </div>
          <div className="surface p-5">
            <h3 className="font-semibold">Which measurement the estimate depends on most</h3>
            <p className="t-small mt-1">Largest change caused by any fault on that measurement.</p>
            <Sensitivity ranking={report.measurement_ranking} delta={report.instability_delta} />
          </div>
        </div>
      )}
      <div className="surface overflow-x-auto p-5">
        <h3 className="font-semibold">Fault by fault</h3>
        <table className="mt-3 w-full min-w-[620px] text-[0.9375rem]">
          <caption className="sr-only">Risk at this hour under each simulated fault, largest change first</caption>
          <thead className="t-label text-left">
            <tr className="border-b border-line">
              <th scope="col" className="py-2 font-normal">Measurement</th><th scope="col" className="font-normal">Simulated fault</th>
              <th scope="col" className="text-right font-normal">Risk</th><th scope="col" className="text-right font-normal">Change</th>
              <th scope="col"><span className="sr-only">Inspect</span></th>
            </tr>
          </thead>
          <tbody>
            {(all ? rows : rows.slice(0, 10)).map(({ s, r, d }) => (
              <tr key={s.id} className="border-b border-line last:border-0">
                <td className="py-2">{NAMES[s.measurement] ?? s.measurement}</td>
                <td title={s.rationale}>{describe(s)}</td>
                <td className="tabular text-right">{crosses(r) ? <span className="font-semibold text-alert" title="On the other side of the alert threshold from the recorded estimate">{pct(r)} ↕</span> : pct(r)}</td>
                <td className={`tabular text-right ${d == null || Math.abs(d) >= report.instability_delta ? 'font-semibold text-amber-ink' : ''}`}>
                  {d == null ? 'no estimate' : `${d >= 0 ? '+' : '−'}${pct(Math.abs(d))}`}
                </td>
                <td className="py-1 text-right">
                  <Button variant="quiet" className="min-h-9 px-2 text-sm" onClick={() => onInspect(s)} label={`Inspect: ${NAMES[s.measurement] ?? s.measurement}, ${describe(s)}`}>Inspect</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length > 10 && (
          <Button variant="quiet" className="mt-2" onClick={() => setAll(!all)}>{all ? 'Show the 10 largest changes' : `Show all ${rows.length} faults`}</Button>
        )}
        <p className="t-small mt-3">Largest change first. Amber change: at or above the instability margin of {pct(report.instability_delta)} ({report.policy_source}). Red risk with ↕: the fault moved the estimate to the other side of the alert threshold.</p>
      </div>
    </div>
  )
}

function Sensitivity({ ranking, delta }: { ranking: [string, number][]; delta: number }) {
  const max = Math.max(delta * 1.3, ...ranking.map(([, d]) => d)) || 1
  const [grown, setGrown] = useState(reducedMotion())
  useEffect(() => { const r = requestAnimationFrame(() => setGrown(true)); return () => cancelAnimationFrame(r) }, [])
  return (
    <ul className="mt-4 space-y-3">
      {ranking.map(([m, d]) => (
        <li key={m} className="grid grid-cols-[minmax(0,11.5rem)_1fr_4.5rem] items-center gap-3">
          <span className="truncate text-[0.9375rem]">{NAMES[m] ?? m}</span>
          <span className="relative h-3 rounded-sm bg-sunken">
            <span className={`absolute inset-y-0 left-0 rounded-sm transition-[width] duration-700 ${d >= delta ? 'bg-amber-mark' : 'bg-teal-mark'}`}
              style={{ width: grown ? `${(d / max) * 100}%` : 0 }} />
            <span className="absolute -inset-y-1.5 border-l-2 border-dashed border-ink-muted" style={{ left: `${(delta / max) * 100}%` }} />
          </span>
          <span className="tabular text-right text-[0.9375rem]">{pct(d)}</span>
        </li>
      ))}
      <li className="t-small">Dashed line: instability margin {pct(delta)}. Amber bars reach or exceed it.</li>
    </ul>
  )
}
