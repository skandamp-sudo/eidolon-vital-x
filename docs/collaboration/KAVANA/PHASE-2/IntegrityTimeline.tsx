// Starter for: frontend/src/components/integrity/IntegrityTimeline.tsx
// Owner: Kavana Y M (@kavana305). Complete the TODOs yourself.
import type { IntegrityFlag, IntegrityKind } from '../../api/types'

export type IntegrityTimelineProps = { flags: IntegrityFlag[]; hours: number }

const SYMBOL: Record<IntegrityKind, string> = {
  missing: 'M',
  stale: 'S',
  frozen: 'F',
  implausible: 'I',
  suspicious_change: 'Δ',
  drift: 'D',
}

export function IntegrityTimeline({ flags, hours }: IntegrityTimelineProps) {
  if (flags.length === 0) {
    return <p className="text-sm text-slate-400">No integrity findings for the tested checks.</p>
  }
  const measurements = [...new Set(flags.map((f) => f.measurement))].sort()

  return (
    <section aria-labelledby="integrity-heading">
      <h3 id="integrity-heading" className="text-sm font-semibold">
        Measurement integrity: patterns to verify
      </h3>
      {/* TODO 1: horizontally scrollable table: rows = measurements, columns = hours 1..hours */}
      {/* TODO 2: in each cell, show SYMBOL[kind] for flags at that measurement and hour;
                  dashed outline for origin === 'simulated'; title = detail + hour + origin */}
      {/* TODO 3: legend for SYMBOL and for observed (solid) vs simulated (dashed) */}
      {/* TODO 4: <details> with every flag as a line of plain text */}
      <p className="sr-only">{measurements.length} measurements with findings over {hours} hours</p>
    </section>
  )
}
