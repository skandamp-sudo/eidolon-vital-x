import comparison from '../../../../artifacts/veritas/BASELINE-COMPARISON.json'
import faults from '../../../../artifacts/veritas/POSITIVE-NEGATIVE-FAULT-RESULTS.json'
import alerts from '../../../../artifacts/veritas/ALERT-POLICY-RESULTS.json'
import calibration from '../../../../artifacts/veritas/CALIBRATION-ANALYSIS.json'
import panels from '../../../../artifacts/veritas/PHYSICAL-PANEL-RESULTS.json'
import curve from '../../../../artifacts/veritas/error-coverage.svg'
import capture from '../../../../artifacts/veritas/capture-coverage.svg'
import reliability from '../../../../artifacts/veritas/reliability.svg'
import {pct} from '../../lib/format'

export function VeritasResults(){
  const d=comparison.paired_v1_minus_matched_band
  return <section className="research-plate space-y-4"><h2>VERITAS · exploratory calibration study</h2>
    <p>{comparison.assessment_stays} assessment stays, {comparison.assessment_hours} sampled hours. These patients contributed to the original probability calibration. Sampling enriched for sepsis.</p>
    <table><caption>Verification on the 36 legacy interventions</caption><thead><tr><th>Policy</th><th>Reviews</th><th>Coverage</th><th>Induced errors flagged</th><th>Retained error</th></tr></thead>
    <tbody>{(['V1','band_matched','band_fixed','ranked_10','ranked_25','GUARD','crossing','integrity_crossing','no_review'] as const).map(k=>{const p=comparison.policies[k];return <tr key={k}>
      <th scope="row">{k.replaceAll('_',' ')}</th><td>{p.reviews}</td><td>{pct(p.coverage.point)}</td><td>{p.induced_flagged}</td><td>{pct(p.retained_error.point)}</td></tr>})}</tbody></table>
    <p>V1 minus matched band capture difference {pct(d.capture.point)} (95% interval {d.capture.ci95.map(x=>pct(x)).join(' to ')}). Retained error difference {pct(d.retained_error.point)} (interval {d.retained_error.ci95.map(x=>pct(x)).join(' to ')}). The prespecified capture advantage was absent.</p>
    <p>Newly induced false alerts {faults['0'].induced}/{faults['0'].scorable} · Newly induced missed alerts {faults['1'].induced}/{faults['1'].scorable}. Physical-unit panel equivalents {panels.physical0.induced}/{panels.physical0.faults} and {panels.physical1.induced}/{panels.physical1.faults}.</p>
    <details><summary>Risk, coverage and calibration curves</summary><img src={curve} alt="Error among retained decisions by automatic coverage for the band, ranked and random queues"/><img src={capture} alt="Capture of newly induced errors by automatic coverage"/><img src={reliability} alt="Observed versus predicted probability in occupied calibration bins"/></details>
    <p>Across {calibration.hours.toLocaleString()} recorded assessment hours, Brier {calibration.brier.point.toFixed(4)}, ECE {calibration.ece.toFixed(4)}, slope {calibration.calibration_slope.toFixed(3)}. A six-hour cooldown reduced notifications per recorded day from {alerts.policies.hourly.notifications_per_recorded_day.point.toFixed(2)} to {alerts.policies.cooldown_6h.notifications_per_recorded_day.point.toFixed(2)}. Challenge utility changed from {alerts.policies.hourly.challenge_utility.point.toFixed(3)} to {alerts.policies.cooldown_6h.challenge_utility.point.toFixed(3)}.</p>
  </section>
}
