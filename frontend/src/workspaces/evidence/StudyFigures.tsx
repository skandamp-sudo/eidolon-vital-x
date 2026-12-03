import { useState } from 'react'
import type { EvidenceSummary } from '../../api/types'
import { FAMILY } from '../../lib/evidence'
import { fixed } from '../../lib/format'
import { Segmented } from '../../components/ui/kit'
import '../core/research.css'

export function StudyFigures({ ev }: { ev: EvidenceSummary }) {
  const [metric, setMetric] = useState<'auroc' | 'auprc'>('auroc')
  const models = ev.models.filter(model => model.development)
  return <figure className="research-plate research-figure" aria-labelledby="study-fig-title">
    <figcaption><p className="research-label">Development study · Model selection</p><h2 id="study-fig-title">Discrimination across training folds</h2>
      <p className="t-small text-[.94rem]">Each bar shows the mean hour-level {metric.toUpperCase()} across patient-grouped training folds. {metric === 'auprc' ? 'Precision–recall performance depends on the prevalence of positive hours.' : 'AUROC measures how often a positive hour ranks above a negative hour.'}</p>
      <div className="mt-4"><Segmented value={metric} label="Development metric" onChange={setMetric} options={[{value:'auroc',label:'AUROC'},{value:'auprc',label:'AUPRC'}]}/></div>
    </figcaption>
    <div className="research-plot" aria-live="polite">{models.length ? models.map(model=>{
      const value=model.development!.cv_mean[metric]
      return <div className="research-axis" key={model.model_id}><header><span>{FAMILY[model.family] ?? model.family}</span><strong>{fixed(value)}</strong></header><progress aria-label={`${model.family} mean ${metric}`} value={value} max={1}/></div>
    }) : <p>Development reports unavailable.</p>}<p className="t-small">Scale 0–1 · {metric.toUpperCase()}</p></div>
  </figure>
}

const FIGURES = [
  ['ROC and precision–recall curves','Per-threshold true-positive, false-positive and precision estimates.'],
  ['Calibration curve','Observed outcome frequency across predicted-risk bins.'],
  ['Fault robustness heatmap','Risk changes grouped by sensor channel and injected fault.'],
  ['Risk versus coverage','Retained predictions as verification requests increase.'],
  ['Verification burden','Requests per patient-hour at the frozen operating point.'],
  ['Patient-level confidence intervals','Uncertainty from resampling complete patient stays.'],
] as const

export function FigureRegister({ ev }: { ev: EvidenceSummary }) {
  return <section aria-labelledby="planned-figures"><h2 id="planned-figures" className="t-heading">Held-out figures</h2>
    <p className="t-small mb-4 mt-1">These figures require held-out evaluation artifacts. Only completed analyses can supply their values.</p>
    <dl className="research-register">{FIGURES.map(([name,description])=><div key={name}><dt>{ev.test_evaluation==='pending'?'Evaluation pending':'Figure unavailable'}</dt><dd><strong>{name}</strong><p className="t-small">{description}</p></dd></div>)}</dl>
  </section>
}
