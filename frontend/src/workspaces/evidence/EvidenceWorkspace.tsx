import { PolicyComparison } from './PolicyComparison'
import {VeritasResults} from './VeritasResults'
import { CalibrationAudit } from './CalibrationAudit'
import { HeldoutResults } from './HeldoutResults'
import { StudyFigures } from './StudyFigures'
import { api } from '../../api/client'
import type { DatasetSummary, DryRun, EvidenceSummary } from '../../api/types'
import { Icon, LoadError, Metric, Notice, Pill, Section, Skeleton } from '../../components/ui/kit'
import { fixed, pct } from '../../lib/format'
import { useLoad } from '../../state/load'
import { activeOf, FAMILY } from '../../lib/evidence'

export function EvidenceWorkspace() {
  const [evidence, reload] = useLoad(api.evidence)
  const [dataset] = useLoad(api.dataset)
  if (evidence.state === 'loading') return <div className="space-y-6"><Skeleton className="h-28" /><Skeleton className="h-72" /></div>
  if (evidence.state === 'error') return <LoadError message={evidence.message} status={evidence.status} onRetry={reload} />
  const ev = evidence.data
  const active = activeOf(ev)
  return (
    <div className="space-y-10">
      <StudyFigures ev={ev} />
      <ProtocolStatus ev={ev} />
      <HeldoutResults ev={ev} />
      <VeritasResults/>
      <PolicyComparison />
      <CalibrationAudit />
      {dataset.state === 'ready' ? <><Provenance d={dataset.data} /><Partitions d={dataset.data} /></>
        : dataset.state === 'error' ? <Notice tone="amber" title="Dataset summary unavailable">{dataset.message}</Notice> : <Skeleton className="h-48" />}
      <Development ev={ev} />
      {active?.dry_run && <DryRunPanel run={active.dry_run} />}
      <Methods ev={ev} />
      {active?.provenance && <section className="research-plate"><p className="research-label">Artifact provenance</p><h2>{active.model_id}</h2>
        <dl className="mt-4 grid gap-4 text-sm md:grid-cols-2">
          <div><dt className="t-label">Model SHA-256</dt><dd className="break-all font-mono">{active.provenance.artifact_sha256}</dd></div>
          <div><dt className="t-label">Training code commit</dt><dd className="break-all font-mono">{active.provenance.git_commit ?? 'Unrecorded'}</dd></div>
        </dl></section>}
      <Limitations />
    </div>
  )
}

function ProtocolStatus({ ev }: { ev: EvidenceSummary }) {
  const done = ev.test_evaluation === 'complete'
  return (
    <section className={`rounded-xl border p-5 sm:p-6 ${done ? 'border-teal/40 bg-teal-wash' : 'border-amber/60 bg-amber-wash'}`} aria-labelledby="proto-h">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="proto-h" className="t-heading">{done ? 'Held-out evaluation complete' : 'Held-out evaluation pending'}</h2>
        <Pill tone={done ? 'teal' : 'amber'}>{done ? 'Complete' : 'Evaluation pending'}</Pill>
      </div>
      <p className="prose-measure mt-2 text-[0.9375rem]">
        {done ? 'Both frozen models have published reports from the joint held-out evaluation.'
          : 'The connected API has not supplied a completed evaluation report.'}
      </p>
      <p className="t-small mt-2 break-all">Frozen protocol {ev.protocol.path}, SHA-256 <span className="tabular">{ev.protocol.sha256 ?? 'missing'}</span></p>
    </section>
  )
}

function Provenance({ d }: { d: DatasetSummary }) {
  return (
    <Section id="prov-h" title="Dataset provenance" description={`${d.dataset_version}, the public PhysioNet/CinC Challenge 2019 training set from two hospital systems.`}>
      <dl className="surface grid grid-cols-2 gap-6 p-5 sm:p-6 md:grid-cols-4">
        <Metric label="Files found" value={d.files_found.total.toLocaleString()} note={`Published: ${d.published_expected_patients.total.toLocaleString()}`} />
        <Metric label="Usable stays" value={d.ingestion.usable_patients.toLocaleString()} note={`${d.ingestion.excluded_patients} excluded`} />
        <Metric label="Hospital A" value={d.by_hospital.A.patients.toLocaleString()} note={`${pct(d.by_hospital.A.sepsis_patient_fraction, 1)} with sepsis`} />
        <Metric label="Hospital B" value={d.by_hospital.B.patients.toLocaleString()} note={`${pct(d.by_hospital.B.sepsis_patient_fraction, 1)} with sepsis`} />
      </dl>
    </Section>
  )
}

export function Partitions({ d }: { d: DatasetSummary }) {
  const s = d.splits
  const total = s.detail.train.patients + s.detail.calibration.patients + s.detail.test.patients
  const parts = [
    { k: 'train' as const, name: 'Training', role: 'Fits the model; cross-validation inside', cls: 'bg-teal-deep text-canvas' },
    { k: 'calibration' as const, name: 'Calibration', role: 'Fits calibration and threshold; demo replay', cls: 'bg-teal text-surface dark:text-sunken' },
    { k: 'test' as const, name: 'Independent test', role: 'Evaluated once, at the end', cls: 'hatch-amber border border-amber-mark text-ink' },
  ]
  return (
    <Section id="part-h" title="Patient partitions" description={`Random patient-level split, stratified by hospital and sepsis status, seed ${s.seed}. ${s.patient_overlap} patients appear in more than one partition.`}>
      <div className="surface p-5 sm:p-6">
        <div className="flex h-12 overflow-hidden rounded-lg" role="img"
          aria-label={parts.map((p) => `${p.name} ${s.detail[p.k].patients} patients`).join(', ')}>
          {parts.map((p) => (
            <div key={p.k} className={`flex items-center justify-center text-sm font-medium ${p.cls}`} style={{ width: `${(s.detail[p.k].patients / total) * 100}%` }}>
              <span className="truncate px-2">{pct(s.detail[p.k].patients / total, 0)}</span>
            </div>
          ))}
        </div>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[520px] text-[0.9375rem]">
            <caption className="sr-only">Patients per partition</caption>
            <thead className="t-label text-left"><tr className="border-b border-line">
              <th scope="col" className="py-2 font-normal">Partition</th><th scope="col" className="font-normal">Used for</th>
              <th scope="col" className="text-right font-normal">Patients</th><th scope="col" className="text-right font-normal">With sepsis</th>
              <th scope="col" className="text-right font-normal">A / B</th></tr></thead>
            <tbody>
              {parts.map((p) => {
                const r = s.detail[p.k]
                return (
                  <tr key={p.k} className="border-b border-line last:border-0">
                    <th scope="row" className="py-2 text-left font-medium">{p.name}</th>
                    <td className="t-small">{p.role}</td>
                    <td className="tabular text-right">{r.patients.toLocaleString()}</td>
                    <td className="tabular text-right">{r.sepsis_patients.toLocaleString()}</td>
                    <td className="tabular text-right">{r.by_hospital.A.toLocaleString()} / {r.by_hospital.B.toLocaleString()}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="t-small mt-3 break-all">Manifest SHA-256 <span className="tabular">{s.manifest_sha256}</span></p>
      </div>
    </Section>
  )
}

function Development({ ev }: { ev: EvidenceSummary }) {
  return (
    <Section id="dev-h" title="Development results" description="Three-fold cross-validation grouped by patient, within the training partition. These guide model choice; they are not test performance.">
      <div className="surface overflow-x-auto p-5 sm:p-6">
        <table className="w-full min-w-[640px] text-[0.9375rem]">
          <caption className="sr-only">Development metrics by model family</caption>
          <thead className="t-label text-left"><tr className="border-b border-line">
            <th scope="col" className="py-2 font-normal">Model</th><th scope="col" className="text-right font-normal">AUROC</th>
            <th scope="col" className="text-right font-normal">AUPRC</th><th scope="col" className="text-right font-normal">Brier</th>
            <th scope="col" className="text-right font-normal">ECE</th><th scope="col" className="text-right font-normal">Fit time</th></tr></thead>
          <tbody>
            {ev.models.filter((m) => m.development).map((m) => {
              const d = m.development!
              return (
                <tr key={m.model_id} className="border-b border-line last:border-0">
                  <th scope="row" className="py-2 text-left font-medium">{FAMILY[m.family] ?? m.family}{m.model_id === ev.active_model && <span className="ml-2"><Pill tone="teal">Active</Pill></span>}</th>
                  <td className="tabular text-right">{fixed(d.cv_mean.auroc)}</td>
                  <td className="tabular text-right">{fixed(d.cv_mean.auprc)}</td>
                  <td className="tabular text-right">{fixed(d.cv_mean.brier)}</td>
                  <td className="tabular text-right">{fixed(d.cv_mean.ece)}</td>
                  <td className="tabular text-right">{Math.round(d.seconds)} s</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="t-small mt-3">Cross-validation scores are uncalibrated and class-weighted, which is why Brier and ECE are high here; calibration is fitted afterwards on separate patients.</p>
      </div>
    </Section>
  )
}

function DryRunPanel({ run }: { run: DryRun }) {
  const subsets = Object.entries(run.subsets)
  const label: Record<string, string> = { all: 'All calibration patients', hospital_A: 'Hospital A', hospital_B: 'Hospital B', excluding_positive_from_hour_1: 'Excluding stays positive from hour 1' }
  return (
    <Section id="dry-h" title="Pipeline dry run on calibration patients"
      description="Checks that the evaluation runner works end to end. Not a performance estimate: the calibrator and threshold were fitted on these same patients.">
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
        {subsets.map(([k, s]) => (
          <div key={k} className="surface p-5">
            <h3 className="font-semibold">{label[k] ?? k}</h3>
            <p className="t-small">{s.patients.toLocaleString()} patients, {s.patient_level.septic_patients} with sepsis</p>
            <dl className="mt-4 grid grid-cols-2 gap-3">
              {typeof s.hour_level !== 'string' && <>
                <Metric label="Sensitivity" value={pct(s.hour_level.at_threshold.sensitivity, 1)} />
                <Metric label="Specificity" value={pct(s.hour_level.at_threshold.specificity, 1)} />
              </>}
              <Metric label="Sepsis stays alerted before onset" value={pct(s.patient_level.septic_flagged_before_onset, 1)} />
              <Metric label="Alert hours per day, no sepsis" value={fixed(s.patient_level.non_septic_flagged_hours_per_24h, 1)} />
            </dl>
          </div>
        ))}
      </div>
      <p className="t-small mt-3">{run.positive_from_hour_1} calibration stays are label-positive from their first hour, so no early warning is possible for them. This historical dry run reported point estimates.</p>
    </Section>
  )
}

function Methods({ ev }: { ev: EvidenceSummary }) {
  const items = [
    ['Outcome', 'The dataset’s SepsisLabel, already positive from 6 hours before the challenge’s sepsis onset time. It is used as published and never shifted again.'],
    ['Features', `${ev.features.count} causal features (${ev.features.version}): the last observed value and hours since it was measured for every vital sign and laboratory value, 6-hour means of the vital signs, and admission details. Each uses that hour and earlier only; hospital and labels are never inputs.`],
    ['Model choice', 'Gradient-boosted trees against a logistic regression baseline, compared on development cross-validation only.'],
    ['Calibration and threshold', 'Isotonic calibration and an 80%-sensitivity alert threshold, both fitted on the calibration partition.'],
    ['Sensor-failure testing', 'Dropout, stuck, miscalibrated, drifting and spiking measurements simulated on copies of the record. A change beyond the 95th percentile of normal hour-to-hour movement, or a threshold crossing, triggers a verification recommendation.'],
    ['Reproducibility', 'Seeds fixed; partitions, protocol and model files identified by SHA-256; every model records the code commit and configuration hash that produced it.'],
  ]
  return (
    <Section id="meth-h" title="Methods">
      <dl className="surface divide-y divide-line">
        {items.map(([k, v]) => (
          <div key={k} className="grid gap-1 px-5 py-4 md:grid-cols-[14rem_1fr] md:gap-6">
            <dt className="font-semibold">{k}</dt><dd className="prose-measure text-[0.9375rem]">{v}</dd>
          </div>
        ))}
      </dl>
    </Section>
  )
}

function Limitations() {
  const items = [
    'Research prototype. Not validated for clinical use and not a diagnostic device.',
    'Retrospective data from two US hospital systems; performance elsewhere is unknown.',
    'Sepsis labels follow the challenge definition and carry its known label noise.',
    'Simulated sensor faults are engineering choices, not measured failure modes from real devices.',
    'A stable estimate under the tested faults says nothing about untested faults, and nothing about the patient’s safety.',
    'Precision is low at the chosen threshold because positive hours are rare; most alerts would be false alarms.',
  ]
  return (
    <Section id="lim-h" title="Limitations">
      <ul className="surface space-y-2 p-5 sm:p-6">
        {items.map((t) => <li key={t} className="flex gap-2 text-[0.9375rem]"><Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />{t}</li>)}
      </ul>
    </Section>
  )
}
