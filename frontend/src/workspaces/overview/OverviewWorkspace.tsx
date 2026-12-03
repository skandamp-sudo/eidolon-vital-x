import { PrismCore } from '../../components/ui/PrismCore'
import { SignalAtlas } from './SignalAtlas'
import {ChannelOrbit} from './ChannelOrbit'
import { api } from '../../api/client'
import type { DatasetSummary, EvidenceSummary } from '../../api/types'
import { activeOf } from '../../lib/evidence'
import { Button, Icon, LoadError, Metric, Notice, Pill, Section, Skeleton } from '../../components/ui/kit'
import { fixed, pct } from '../../lib/format'
import { useApp } from '../../state/context'
import { useLoad, type Load, type Route } from '../../state/load'

const NAV: { route: Route; title: string; body: string }[] = [
  { route: 'monitor', title: 'Replay a patient', body: 'Watch the risk estimate evolve hour by hour beside six vital signs.' },
  { route: 'lab', title: 'Break a sensor on purpose', body: 'Simulate a failing measurement and see whether the estimate holds.' },
  { route: 'studio', title: 'Open Data Studio', body: 'Select, validate and score an observation history on the local console.' },
  { route: 'guard', title: 'Check measurement integrity', body: 'See where readings are missing, stale or frozen, and which checks run.' },
  { route: 'core', title: 'Inspect the model', body: 'Training, calibration, threshold, provenance and patient isolation.' },
  { route: 'evidence', title: 'Read the evidence', body: 'Partitions, development results, methods, limitations and protocol status.' },
]

export function OverviewWorkspace({ onJudge, onExperiment }: { onJudge?: () => void; onExperiment: () => void }) {
  const { model, patients, select, go, reloadAll, timeline, latest, measurement, hour, setHour } = useApp()
  const [evidence, reloadEvidence] = useLoad(api.evidence)
  const [dataset, reloadDataset] = useLoad(api.dataset)
  const failure = [model, patients, timeline, evidence, dataset].find(load => load?.state === 'error')
  function retry() {
    if (model.state === 'error' || patients.state === 'error' || timeline?.state === 'error') reloadAll()
    if (evidence.state === 'error') reloadEvidence()
    if (dataset.state === 'error') reloadDataset()
  }

  const active = evidence.state === 'ready' ? activeOf(evidence.data) : null
  const tl = timeline?.state === 'ready' && model.state === 'ready' ? timeline.data : null
  const reviewed = tl && latest?.model === tl.model_id && latest.patient === tl.patient_ref && latest.hour === hour && latest.measurement===measurement ? latest : null
  return (
    <div className="space-y-6">
      <section className="overview-lead">
        <div className="overview-story">
          <span className="instrument-label"><span className="series-mark" /> VITAL-X PRISM</span>
          <h1>Can one sensor<br/> <em>change the alert?</em></h1>
          <p>Replay a recorded ICU stay and change one measurement. Inspect what happens to the model’s sepsis risk estimate.</p>
          <div className="story-actions">{onJudge && <Button variant="primary" onClick={onJudge}><Icon name="play" className="h-4 w-4"/>Judge experience</Button>}
          <Button onClick={onExperiment}><Icon name="flask" className="h-4 w-4"/>Signature experiment</Button></div>
        </div>
        <PrismCore orbit={Boolean(tl)} phase={reviewed?.verdict === 'verification_recommended' ? 'review' : tl && tl.risk[tl.hours.indexOf(hour)] != null ? 'ready' : timeline?.state === 'loading' ? 'processing' : 'unavailable'}
          status={reviewed ? reviewed.scope+' · '+reviewed.verdict.replaceAll('_',' ') : tl ? tl.risk[tl.hours.indexOf(hour)] != null ? 'Prediction returned' : 'Risk unavailable' : timeline?.state === 'loading' ? 'Loading replay' : 'Replay unavailable'}
          detail={tl ? tl.patient_ref+' · '+tl.source+' · Hour '+hour : undefined}/>
      </section>
      <ChannelOrbit tl={tl}/>
      {failure?.state === 'error' && <LoadError message={failure.message} status={failure.status} onRetry={retry} />}
      <dl className="study-strip">
        <Metric label="ICU stays" value={dataset.state==='ready'?dataset.data.overall.patients.toLocaleString():'—'} note="PhysioNet / CinC 2019"/>
        <Metric label="Patient-hours" value={dataset.state==='ready'?dataset.data.overall.hourly_rows.toLocaleString():'—'} note="Recorded observations"/>
        <Metric label="Development AUROC" value={fixed(active?.development?.cv_mean.auroc)} note="Patient-grouped training CV"/>
        <Metric label="Evaluation" value={evidence.state==='ready' ? (evidence.data.test_evaluation==='complete'?'Reported':'Pending') : '—'} note="Internal patient holdout"/>
      </dl>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {tl ? <SignalAtlas tl={tl} hour={hour} onHour={setHour}/> :
          <div className="atlas"><span className="instrument-label">Patient signal atlas</span><p>{timeline?.state==='error' ? timeline.message : model.state==='error' ? 'Model unavailable' : 'Loading recorded signals…'}</p></div>}
        <section className="surface p-5 sm:p-6" aria-labelledby="demo-h">
          <h2 id="demo-h" className="t-heading">Start with a demonstration case</h2>
          <p className="t-small mt-1">Generated cases for research demonstration.</p>
          {patients.state === 'loading' && <Skeleton className="mt-4 h-32" />}
          {patients.state === 'error' && <p className="mt-4 text-alert">{patients.message}</p>}
          {patients.state === 'ready' && (
            <ul className="mt-4 space-y-3">
              {patients.data.synthetic.map((p) => (
                <li key={p.patient_ref}>
                  <button type="button" onClick={() => { select(p.patient_ref); go('monitor') }}
                    className="group w-full rounded-xl border border-line p-4 text-left transition-colors hover:border-teal hover:bg-teal-wash">
                    <span className="flex items-center justify-between gap-3">
                      <span className="font-semibold">{p.title}</span>
                      <span className="t-small flex items-center gap-1 group-hover:text-teal-ink">{p.hours} h <Icon name="chevron" className="h-4 w-4" /></span>
                    </span>
                    <span className="t-small mt-1 block">{p.description}</span>
                  </button>
                </li>
              ))}
              {patients.data.historical.length>0 && <li className="t-small">{patients.data.historical.length} historical stays from the calibration partition are also available.</li>}
            </ul>
          )}
        </section>
      </div>

      <StatusPanel evidence={evidence} />
      <DatasetPanel dataset={dataset} />

      <Section id="ws-h" title="Workspaces">
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {NAV.map((n) => (
            <li key={n.route}>
              <a href={`#/${n.route}`} onClick={(e) => { e.preventDefault(); go(n.route) }}
                className="flex h-full flex-col rounded-xl border border-line bg-surface p-4 transition-colors hover:border-teal">
                <Icon name={n.route} className="h-6 w-6 text-teal-ink" />
                <span className="mt-3 font-semibold">{n.title}</span>
                <span className="t-small mt-1">{n.body}</span>
              </a>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  )
}

function StatusPanel({ evidence }: { evidence: Load<EvidenceSummary> }) {
  const { model } = useApp()
  const ev = evidence.state === 'ready' ? evidence.data : null
  const active = ev ? activeOf(ev) : undefined
  const steps: { label: string; done: boolean | null; note: string }[] = [
    { label: 'Dataset ingested and checked', done: ev ? true : null, note: 'PhysioNet/CinC 2019, both hospitals' },
    { label: 'Patients partitioned', done: ev ? true : null, note: 'Train, calibration and test, no patient in two' },
    { label: 'Causal features', done: ev ? true : null, note: ev ? `${ev.features.count} features, ${ev.features.version}` : '' },
    { label: 'Models trained and calibrated', done: ev ? ev.models.every((m) => m.provenance?.calibrated) : null, note: ev ? `${ev.models.length} model families` : '' },
    { label: 'Alert threshold derived', done: active ? !!active.policy : null, note: 'On the calibration partition only' },
    { label: 'Held-out test evaluation', done: ev ? ev.test_evaluation === 'complete' : null, note: ev?.test_evaluation === 'complete' ? 'Complete' : 'Pending: run once, under the frozen protocol' },
  ]
  return (
    <section className="surface p-5 sm:p-6" aria-labelledby="status-h">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="status-h" className="t-heading">Where the study stands</h2>
        {model.state === 'ready' && <Pill tone="teal" title={model.data.model_id}><Icon name="check" className="h-3.5 w-3.5" />Gradient-boosted model active</Pill>}
      </div>
      {evidence.state === 'loading' && <Skeleton className="mt-4 h-56" />}
      {evidence.state === 'error' && <p className="mt-4 text-alert">{evidence.message}</p>}
      {ev && (
        <>
          <ol className="mt-4 space-y-2.5">
            {steps.map((s) => (
              <li key={s.label} className="grid grid-cols-[1.5rem_1fr] gap-2">
                <span aria-hidden="true" className={`mt-0.5 flex h-5 w-5 items-center justify-center rounded-full ${s.done ? 'bg-teal text-surface' : 'border-2 border-dashed border-amber-mark'}`}>
                  {s.done && <Icon name="check" className="h-3.5 w-3.5" />}
                </span>
                <span>
                  <span className="font-medium">{s.label}</span>
                  <span className="sr-only">{s.done ? ', done' : ', pending'}</span>
                  <span className="t-small block">{s.note}</span>
                </span>
              </li>
            ))}
          </ol>
          {active?.development && (
            <dl className="rule-t mt-5 grid grid-cols-2 gap-4 pt-4 sm:grid-cols-3">
              <Metric label="Development AUROC" value={fixed(active.development.cv_mean.auroc)} note="Mean of 3 cross-validation folds on training patients" />
              <Metric label="Development AUPRC" value={fixed(active.development.cv_mean.auprc)} note="Low because positive hours are rare" />
              <Metric label="Held-out test" value={active.test ? "Reported" : "Pending"} note="Independent patient partition" />
            </dl>
          )}
        </>
      )}
    </section>
  )
}

function DatasetPanel({ dataset }: { dataset: Load<DatasetSummary> }) {
  const { go } = useApp()
  if (dataset.state === 'loading') return <Skeleton className="h-36" />
  if (dataset.state === 'error')
    return <Notice tone="amber" title="Dataset summary unavailable">{dataset.message}</Notice>
  const d = dataset.data
  const o = d.overall
  return (
    <Section id="data-h" title="The data behind the model" description={`${d.dataset_version}. Each row is one patient-hour in an intensive care unit.`}>
      <dl className="surface grid grid-cols-2 gap-6 p-5 sm:p-6 md:grid-cols-4">
        <Metric emphasis label="ICU stays" value={o.patients.toLocaleString()} note="Two hospital systems" />
        <Metric emphasis label="Patient-hours" value={o.hourly_rows.toLocaleString()} note={`Median stay ${o.length_of_stay_hours.p50} h`} />
        <Metric emphasis label="Stays with sepsis" value={pct(o.sepsis_patient_fraction, 1)} note={`${o.sepsis_patients.toLocaleString()} stays`} />
        <Metric emphasis label="Positive-label hours" value={pct(o.positive_hourly_prevalence, 1)} note="Why alerts have low precision" />
      </dl>
      <div className="mt-4"><Button variant="quiet" onClick={() => go('evidence')}>See partitions and methods<Icon name="chevron" className="h-4 w-4" /></Button></div>
    </Section>
  )
}
