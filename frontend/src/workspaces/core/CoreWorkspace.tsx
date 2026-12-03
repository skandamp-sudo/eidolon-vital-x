import { api } from '../../api/client'
import type { DatasetSummary, EvidenceModel, EvidenceSummary } from '../../api/types'
import { Icon, LoadError, Metric, Notice, Pill, Section, Skeleton } from '../../components/ui/kit'
import { fixed, pct } from '../../lib/format'
import { useLoad, type Load } from '../../state/load'
import { activeOf, FAMILY } from '../../lib/evidence'

export function CoreWorkspace() {
  const [evidence, reload] = useLoad(api.evidence)
  const [dataset] = useLoad(api.dataset)
  if (evidence.state === 'loading') return <div className="space-y-6"><Skeleton className="h-40" /><Skeleton className="h-72" /></div>
  if (evidence.state === 'error') return <LoadError message={evidence.message} status={evidence.status} onRetry={reload} />
  const ev = evidence.data
  const active = activeOf(ev)
  return (
    <div className="space-y-10">
      <Pipeline ev={ev} />
      {active ? <ActiveModel m={active} /> : <Notice tone="amber" title="No active model">Set VITALX_ACTIVE_MODEL when starting the API.</Notice>}
      <Comparison ev={ev} />
      <Isolation dataset={dataset} />
    </div>
  )
}

function Pipeline({ ev }: { ev: EvidenceSummary }) {
  const steps = [
    { t: 'Hourly ICU record', d: 'Vital signs, laboratory values and demographics, one row per hour' },
    { t: 'Causal features', d: `${ev.features.count} features (${ev.features.version}); each hour sees only its own past` },
    { t: 'Risk model', d: 'Gradient-boosted trees, trained on training patients only' },
    { t: 'Isotonic calibration', d: 'Turns scores into probabilities, fitted on calibration patients' },
    { t: 'Alert threshold', d: 'Flags 80% of positive-label hours on calibration patients' },
  ]
  return (
    <Section id="pipe-h" title="How an estimate is made" description="Each step uses a separate group of patients where it learns anything, so no step is graded on data it was fitted to.">
      <ol className="grid gap-3 md:grid-cols-5" aria-label="Pipeline steps, in order">
        {steps.map((s, i) => (
          <li key={s.t} className="relative rounded-xl border border-line bg-surface p-4">
            <span className="t-small tabular">Step {i + 1}</span>
            <p className="mt-1 font-semibold">{s.t}</p>
            <p className="t-small mt-1">{s.d}</p>
            {i < steps.length - 1 && <Icon name="chevron" className="absolute top-1/2 -right-3.5 z-10 hidden h-5 w-5 -translate-y-1/2 rounded-full bg-canvas text-ink-muted md:block" />}
          </li>
        ))}
      </ol>
      <p className="t-small mt-3">In the Lab, the stability check sits after step 5: it repeats steps 2 to 4 on copies of the record with a simulated sensor fault.</p>
    </Section>
  )
}

function ActiveModel({ m }: { m: EvidenceModel }) {
  const dev = m.development
  const pol = m.policy
  const prov = m.provenance
  const cal = dev?.calibration_split
  return (
    <Section id="active-h" title={`Active model: ${FAMILY[m.family] ?? m.family}`} description={<span className="tabular">{m.model_id}</span>}>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="surface p-5">
          <h3 className="font-semibold">Development discrimination</h3>
          <p className="t-small mt-1">Cross-validated on training patients. Not a held-out test result.</p>
          {dev && (
            <>
              <dl className="mt-4 grid grid-cols-2 gap-4">
                <Metric emphasis label="AUROC, mean" value={fixed(dev.cv_mean.auroc)} />
                <Metric emphasis label="AUPRC, mean" value={fixed(dev.cv_mean.auprc)} />
              </dl>
              <table className="mt-4 w-full text-[0.9375rem]">
                <caption className="sr-only">Per-fold development metrics</caption>
                <thead className="t-label text-left"><tr className="border-b border-line"><th scope="col" className="py-1.5 font-normal">Fold</th><th scope="col" className="text-right font-normal">AUROC</th><th scope="col" className="text-right font-normal">AUPRC</th></tr></thead>
                <tbody>{dev.cv_folds.map((f) => (
                  <tr key={f.fold} className="border-b border-line last:border-0"><td className="py-1.5">{f.fold}</td><td className="tabular text-right">{fixed(f.auroc)}</td><td className="tabular text-right">{fixed(f.auprc)}</td></tr>
                ))}</tbody>
              </table>
            </>
          )}
        </div>
        <div className="surface p-5">
          <h3 className="font-semibold">Calibration</h3>
          <p className="t-small mt-1">Method: {dev?.config.calibration ?? 'unknown'}, fitted on {dev?.calibration_patients?.toLocaleString() ?? 'calibration'} calibration patients.</p>
          {cal && (
            <table className="mt-4 w-full text-[0.9375rem]">
              <caption className="sr-only">Calibration partition metrics before and after calibration</caption>
              <thead className="t-label text-left"><tr className="border-b border-line"><th scope="col" className="py-1.5 font-normal">Metric</th><th scope="col" className="text-right font-normal">Before</th><th scope="col" className="text-right font-normal">After*</th></tr></thead>
              <tbody>
                {(['auroc', 'auprc', 'brier', 'ece'] as const).map((k) => (
                  <tr key={k} className="border-b border-line last:border-0">
                    <td className="py-1.5">{k === 'ece' ? 'Calibration error (ECE)' : k === 'brier' ? 'Brier score' : k.toUpperCase()}</td>
                    <td className="tabular text-right">{fixed(cal.uncalibrated[k])}</td>
                    <td className="tabular text-right">{fixed(cal.calibrated_in_sample[k])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="t-small mt-3">*In-sample: measured on the same patients the calibrator was fitted on, so optimistic. The held-out test will give the honest figure.</p>
        </div>
        <div className="surface p-5">
          <h3 className="font-semibold">Alert policy</h3>
          {pol && (
            <>
              <dl className="mt-4 grid grid-cols-2 gap-4">
                <Metric emphasis label="Alert threshold" value={pct(pol.threshold)} />
                <Metric emphasis label="Instability margin" value={pct(pol.instability_delta)} />
              </dl>
              <p className="t-small mt-3">Threshold chosen for {pct(pol.target_sensitivity, 0)} sensitivity at the hour level. Margin: {pol.instability_delta_rule}.</p>
              <dl className="rule-t mt-4 grid grid-cols-2 gap-3 pt-3">
                <Metric label="Sensitivity*" value={pct(pol.operating_point_in_sample.sensitivity, 1)} />
                <Metric label="Specificity*" value={pct(pol.operating_point_in_sample.specificity, 1)} />
                <Metric label="Precision*" value={pct(pol.operating_point_in_sample.ppv, 1)} />
                <Metric label="Hours flagged*" value={pct(pol.operating_point_in_sample.flagged_fraction, 1)} />
              </dl>
              <p className="t-small mt-2">*{pol.note}</p>
            </>
          )}
        </div>
      </div>
      {prov && (
        <details className="surface mt-6 p-5">
          <summary className="cursor-pointer font-semibold">Provenance</summary>
          <dl className="mt-3 grid gap-3 text-[0.9375rem] md:grid-cols-2">
            {([['Created', prov.created_at_utc], ['Code commit', prov.git_commit], ['Configuration hash', prov.config_hash],
              ['scikit-learn', prov.sklearn_version], ['Model file SHA-256', prov.artifact_sha256], ['Partition manifest SHA-256', prov.split_manifest_sha256]] as const)
              .map(([k, v]) => <div key={k} className="min-w-0"><dt className="t-label">{k}</dt><dd className="tabular break-all">{v ?? 'not recorded'}</dd></div>)}
          </dl>
        </details>
      )}
    </Section>
  )
}

function Comparison({ ev }: { ev: EvidenceSummary }) {
  const models = ev.models.filter((m) => m.development)
  if (models.length < 2) return null
  const max = 1
  const min = 0.5
  const x = (v: number) => `${((v - min) / (max - min)) * 100}%`
  return (
    <Section id="cmp-h" title="Why gradient-boosted trees" description="Both families were trained on the same patients and features. Selection used development results only.">
      <div className="surface p-5 sm:p-6">
        <p className="t-label">Development AUROC per cross-validation fold (0.5 = chance, 1 = perfect)</p>
        <div className="mt-4 space-y-5">
          {models.map((m) => {
            const dev = m.development!
            const active = m.model_id === ev.active_model
            return (
              <div key={m.model_id} className="grid items-center gap-3 sm:grid-cols-[12rem_1fr_4rem]">
                <span className="font-medium">{FAMILY[m.family] ?? m.family}{active && <span className="ml-2"><Pill tone="teal">Active</Pill></span>}</span>
                <div className="relative h-8" role="img" aria-label={`${FAMILY[m.family]}: folds ${dev.cv_folds.map((f) => fixed(f.auroc)).join(', ')}; mean ${fixed(dev.cv_mean.auroc)}`}>
                  <div className="absolute inset-x-0 top-1/2 h-px bg-line-strong" />
                  {dev.cv_folds.map((f) => (
                    <span key={f.fold} className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface ${active ? 'bg-teal-mark' : 'bg-ink-muted'}`} style={{ left: x(f.auroc) }} />
                  ))}
                  <span className="absolute top-0 bottom-0 w-0.5 -translate-x-1/2 bg-ink" style={{ left: x(dev.cv_mean.auroc) }} />
                </div>
                <span className="tabular text-right">{fixed(dev.cv_mean.auroc)}</span>
              </div>
            )
          })}
          <div className="grid gap-3 sm:grid-cols-[12rem_1fr_4rem]">
            <span />
            <div className="t-small flex justify-between tabular"><span>0.50</span><span>0.75</span><span>1.00</span></div>
          </div>
        </div>
        <p className="t-small mt-3">Dots: individual folds. Bar: mean. AUPRC means {models.map((m) => `${FAMILY[m.family] ?? m.family} ${fixed(m.development!.cv_mean.auprc)}`).join(', ')}.</p>
      </div>
    </Section>
  )
}

function Isolation({ dataset }: { dataset: Load<DatasetSummary> }) {
  if (dataset.state !== 'ready') return null
  const s = dataset.data.splits
  return (
    <Section id="iso-h" title="Patient isolation" description="Patients, not hours, are assigned to one partition. No patient appears in two.">
      <div className="surface grid gap-6 p-5 sm:p-6 md:grid-cols-[1fr_auto]">
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Metric label="Training" value={s.detail.train.patients.toLocaleString()} note="Fits the model" />
          <Metric label="Calibration" value={s.detail.calibration.patients.toLocaleString()} note="Fits calibration and threshold; replayed in Monitor" />
          <Metric label="Test" value={s.detail.test.patients.toLocaleString()} note="Sealed until the single frozen evaluation" />
        </dl>
        <div className="flex items-center gap-2 self-center">
          <Icon name="check" className="h-5 w-5 text-teal-ink" />
          <span><span className="font-semibold tabular">{s.patient_overlap}</span> patients shared between partitions</span>
        </div>
      </div>
    </Section>
  )
}

