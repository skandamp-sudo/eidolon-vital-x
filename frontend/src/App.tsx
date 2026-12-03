import { useCallback, useEffect, useState } from 'react'
import { api, ApiError } from './api/client'
import type { ActiveModel, PatientList, Timeline } from './api/types'
import { pct } from './lib/format'
import { PatientRail } from './shell/PatientRail'
import { LabWorkspace } from './workspaces/lab/LabWorkspace'
import { MonitorWorkspace } from './workspaces/monitor/MonitorWorkspace'

type Tab = 'monitor' | 'lab'
type Load<T> = { state: 'loading' } | { state: 'error'; message: string } | { state: 'ready'; data: T }

const errText = (e: unknown) => (e instanceof ApiError ? e.message : 'Unexpected error.')

export default function App() {
  const [tab, setTab] = useState<Tab>('monitor')
  const [model, setModel] = useState<Load<ActiveModel>>({ state: 'loading' })
  const [patients, setPatients] = useState<Load<PatientList>>({ state: 'loading' })
  const [selected, setSelected] = useState<string | null>(null)
  const [loaded, setLoaded] = useState<{ ref: string; load: Load<Timeline> } | null>(null)
  const [hour, setHour] = useState(1)

  const fetchAll = useCallback(() => {
    api.model().then((data) => setModel({ state: 'ready', data }),
      (e) => setModel({ state: 'error', message: errText(e) }))
    api.patients().then((data) => {
      setPatients({ state: 'ready', data })
      setSelected((s) => s ?? data.synthetic[0]?.patient_ref ?? null)
    }, (e) => setPatients({ state: 'error', message: errText(e) }))
  }, [])
  useEffect(fetchAll, [fetchAll])
  const boot = () => { setModel({ state: 'loading' }); setPatients({ state: 'loading' }); fetchAll() }

  const modelId = model.state === 'ready' ? model.data.model_id : null
  useEffect(() => {
    if (!modelId || !selected) return
    let live = true
    api.timeline(modelId, selected).then((data) => {
      if (!live) return
      setLoaded({ ref: selected, load: { state: 'ready', data } })
      setHour(data.hours[data.hours.length - 1] ?? 1)
    }, (e) => live && setLoaded({ ref: selected, load: { state: 'error', message: errText(e) } }))
    return () => { live = false }
  }, [modelId, selected])
  const timeline: Load<Timeline> | null =
    loaded && loaded.ref === selected ? loaded.load : selected ? { state: 'loading' } : null

  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-rule bg-obsidian">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 px-5 py-3">
          <div>
            <h1 className="font-display text-lg font-semibold">EIDOLON VITAL-X</h1>
            <p className="text-xs text-ink-muted">Sensor-failure-aware sepsis risk, research console</p>
          </div>
          <nav aria-label="Workspaces" className="flex gap-1 rounded-lg bg-graphite p-1">
            {(['monitor', 'lab'] as const).map((t) => (
              <button key={t} type="button" onClick={() => setTab(t)} aria-current={tab === t ? 'page' : undefined}
                className={`rounded-md px-4 py-1.5 text-sm font-medium ${tab === t
                  ? 'bg-graphite-2 text-ink shadow-[inset_0_-2px_0_var(--color-cyan)]' : 'text-ink-muted hover:text-ink'}`}>
                {t === 'monitor' ? 'Monitor' : 'Lab'}
              </button>
            ))}
          </nav>
          <ModelBadge model={model} onRetry={boot} />
        </div>
        <p className="border-t border-rule bg-graphite px-5 py-1.5 text-xs text-ink-muted">
          Research prototype, not a clinically validated diagnostic system. Runs on this computer only.
        </p>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        <PatientRail patients={patients} selected={selected} onSelect={setSelected} onRetry={boot} />
        <main className="min-w-0 flex-1 p-4 lg:p-6">
          {model.state === 'error' ? (
            <Empty title="No model is active" body={model.message} onRetry={boot} />
          ) : patients.state === 'loading' ? (
            <Skeleton />
          ) : !selected ? (
            <Empty title="Choose a patient" body="Pick a synthetic case or a historical stay from the list to start." />
          ) : timeline == null || timeline.state === 'loading' ? (
            <Skeleton />
          ) : timeline.state === 'error' ? (
            <Empty title="This stay could not be loaded" body={timeline.message} />
          ) : tab === 'monitor' ? (
            <MonitorWorkspace timeline={timeline.data} hour={hour} onHour={setHour} />
          ) : (
            <LabWorkspace timeline={timeline.data} hour={hour} onHour={setHour} />
          )}
        </main>
      </div>
    </div>
  )
}

function ModelBadge({ model, onRetry }: { model: Load<ActiveModel>; onRetry: () => void }) {
  if (model.state === 'loading') return <p className="ml-auto text-sm text-ink-muted">Connecting to the model…</p>
  if (model.state === 'error')
    return (
      <p className="ml-auto text-sm text-amber">
        Model unavailable. <button type="button" className="underline" onClick={onRetry}>Retry</button>
      </p>
    )
  const m = model.data
  return (
    <dl className="ml-auto grid grid-cols-[auto_auto] gap-x-3 text-xs sm:grid-cols-[auto_auto_auto_auto]">
      <dt className="text-ink-muted">Model</dt>
      <dd className="tabular">{m.model_id}{m.calibrated ? ', calibrated' : ', uncalibrated'}</dd>
      <dt className="text-ink-muted">Alert threshold</dt>
      <dd className="tabular" title={m.policy.source}>{pct(m.policy.threshold)}</dd>
    </dl>
  )
}

export function Empty({ title, body, onRetry }: { title: string; body: string; onRetry?: () => void }) {
  return (
    <div className="panel mx-auto mt-10 max-w-lg p-6">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-ink-muted">{body}</p>
      {onRetry && (
        <button type="button" onClick={onRetry}
          className="mt-4 rounded-md border border-rule px-3 py-1.5 text-sm hover:border-cyan">Retry</button>
      )}
    </div>
  )
}

function Skeleton() {
  return (
    <div aria-busy="true" aria-label="Loading the stay" className="space-y-4">
      <div className="h-8 w-64 animate-pulse rounded bg-graphite" />
      <div className="h-64 animate-pulse rounded-lg bg-graphite" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-36 animate-pulse rounded-lg bg-graphite" />)}
      </div>
    </div>
  )
}
