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
