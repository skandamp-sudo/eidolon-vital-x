// Starter for: frontend/src/components/risk/RiskStatus.tsx
// Owner: Kavana Y M (@kavana305). Complete the TODOs yourself.
import type { StabilityVerdict } from '../../api/types'

export type RiskStatusProps = {
  risk: number | null
  threshold: number
  verdict?: StabilityVerdict
}

// 0.0166 -> "1.66%", 0.1234 -> "12.3%"
function formatPercent(_p: number): string {
  // TODO 1: two decimals below 10%, one decimal from 10% up, then a % sign
  return ''
}

export function RiskStatus({ risk, threshold, verdict }: RiskStatusProps) {
  const unavailable = risk === null || verdict === 'risk_unavailable'
  const unstable = verdict === 'verification_recommended'

  // TODO 2: choose the main message and token classes (see TASK.md) for the three states:
  //   unavailable          -> amber,  "Risk unavailable: verify patient directly"
  //   risk >= threshold    -> red,    "Elevated sepsis risk: clinical review recommended"
  //   otherwise            -> neutral grey (NOT green), "Below alert threshold"
  // Reserved by the contributor's unfinished display states.
  void [formatPercent, threshold, unavailable, unstable]
  let message = ''
  let tone = ''

  return (
    <div
      role="status"
      aria-label={/* TODO 3: a full sentence a screen reader can read, e.g. message + percent */ ''}
      className={`rounded-lg border p-4 ${tone}`}
    >
      <p className="text-sm font-semibold">{message}</p>
      {/* TODO 4: when not unavailable, show formatPercent(risk) and the threshold */}
      {/* TODO 5: when `unstable`, show the extra amber line about verifying measurements */}
      <p className="mt-2 text-xs text-slate-400">Research prototype, not for clinical use.</p>
    </div>
  )
}
