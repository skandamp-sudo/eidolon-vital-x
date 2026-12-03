// Starter for: frontend/src/components/risk/RiskStatus.tsx
// Owner: Kavana Y M (@kavana305). Complete the TODOs yourself.
import type { StabilityVerdict } from '../../api/types'

export type RiskStatusProps = {
  risk: number | null
  threshold: number
  verdict?: StabilityVerdict
}

// 0.1234 -> "12.3%"
function formatPercent(p: number): string {
  // TODO 1: return the percentage with one decimal place and a % sign
  return ''
}

export function RiskStatus({ risk, threshold, verdict }: RiskStatusProps) {
  const unavailable = risk === null || verdict === 'risk_unavailable'
  const unstable = verdict === 'verification_recommended'

  // TODO 2: choose the main message and Tailwind classes for the three states:
  //   unavailable          -> amber,  "Risk unavailable: verify patient directly"
  //   risk >= threshold    -> red,    "Elevated sepsis risk: clinical review recommended"
  //   otherwise            -> neutral grey (NOT green), "Below alert threshold"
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
