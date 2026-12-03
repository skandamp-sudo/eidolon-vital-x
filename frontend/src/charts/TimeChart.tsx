import { useId, useMemo, useState } from 'react'
import type { IntegrityFlag, Series } from '../api/types'
import { indexAt, useWidth } from '../lib/format'

export type Line = { key: string; label: string; values: Series; color: string; dashed?: boolean }

type Props = {
  title: string
  hours: number[]
  lines: Line[]
  height?: number
  yDomain?: [number, number]
  yFormat?: (v: number) => string
  threshold?: { value: number; label: string }
  /** hours where the dataset label is positive (shaded, never a prediction) */
  labelBand?: Series | null
  /** draw data only up to this hour (replay) */
  revealTo?: number
  cursor?: number
  flags?: IntegrityFlag[]
  compact?: boolean
}

const PAD = { l: 44, r: 12, t: 10, b: 22 }
const FLAG_LANE = 10

function niceDomain(vals: number[], pad = 0.08): [number, number] {
  if (!vals.length) return [0, 1]
  let lo = Math.min(...vals)
  let hi = Math.max(...vals)
  if (lo === hi) { lo -= 1; hi += 1 }
  const d = (hi - lo) * pad
  return [lo - d, hi + d]
}

function ticks([lo, hi]: [number, number], n: number): number[] {
  const step = (hi - lo) / n
  const mag = 10 ** Math.floor(Math.log10(step))
  const nice = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((m) => m >= step) ?? step
  const out: number[] = []
  for (let v = Math.ceil(lo / nice) * nice; v <= hi + 1e-9; v += nice) out.push(+v.toFixed(10))
  return out
}

/** Hourly time series with gaps kept as gaps, an optional threshold, label shading, a replay
 *  cursor and integrity-flag ticks. One y-scale only. Hover shows exact values. */
export function TimeChart({
  title, hours, lines, height = 180, yDomain, yFormat = (v) => v.toFixed(1), threshold,
  labelBand, revealTo, cursor, flags = [], compact = false,
}: Props) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const clipId = useId()
  const lane = flags.length ? FLAG_LANE + 4 : 0
  const W = Math.max(width, 240)
  const H = height
  const x0 = PAD.l, x1 = W - PAD.r, y0 = PAD.t, y1 = H - PAD.b - lane
  const last = revealTo == null ? hours.length - 1 : indexAt(hours, revealTo)

  const [dLo, dHi] = useMemo(() => {
    if (yDomain) return yDomain
    const vals = lines.flatMap((l) => l.values.filter((v): v is number => v != null))
    if (threshold) vals.push(threshold.value)
    return niceDomain(vals)
  }, [lines, yDomain, threshold])

  const hMin = hours[0] ?? 1
  const hMax = Math.max(hours[hours.length - 1] ?? 2, hMin + 1)
  const sx = (h: number) => x0 + ((h - hMin) / (hMax - hMin)) * (x1 - x0)
  const sy = (v: number) => y1 - ((v - dLo) / (dHi - dLo)) * (y1 - y0)

  const paths = lines.map((l) => {
    let d = ''
    const dots: [number, number][] = []
    for (let i = 0; i <= last; i++) {
      const v = l.values[i]
      if (v == null) continue
      const prev = i > 0 ? l.values[i - 1] : null
      const next = i < last ? l.values[i + 1] : null
      d += `${prev == null ? 'M' : 'L'}${sx(hours[i]).toFixed(1)},${sy(v).toFixed(1)}`
      if (prev == null && next == null) dots.push([sx(hours[i]), sy(v)])
    }
    return { ...l, d, dots }
  })

  const bands: [number, number][] = []
  if (labelBand) {
    let start: number | null = null
    labelBand.forEach((v, i) => {
      if (v === 1 && start == null) start = hours[i]
      if (v !== 1 && start != null) { bands.push([start, hours[i - 1]]); start = null }
    })
    if (start != null) bands.push([start, hours[hours.length - 1]])
  }

  const visibleFlags = flags.filter((f) => revealTo == null || f.hour <= revealTo)
  const hi = hover != null && hover <= last ? hover : null

  function onMove(e: React.PointerEvent<SVGRectElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / rect.width) * (x1 - x0) + x0
    const h = hMin + ((px - x0) / (x1 - x0)) * (hMax - hMin)
    let best = 0
    for (let i = 1; i < hours.length; i++) if (Math.abs(hours[i] - h) < Math.abs(hours[best] - h)) best = i
    setHover(best)
  }

  const yt = ticks([dLo, dHi], compact ? 2 : 4)
  const xt = ticks([hMin, hMax], Math.max(2, Math.floor((x1 - x0) / 90))).filter((t) => t >= hMin)

  return (
    <figure className="chart" ref={ref}>
      <figcaption className="sr-only">{title}</figcaption>
      <svg width={W} height={H} role="img" aria-label={title} className="block overflow-visible">
        <defs>
          <clipPath id={clipId}><rect x={x0} y={y0 - 4} width={x1 - x0} height={y1 - y0 + 8} /></clipPath>
          <pattern id={`${clipId}-hatch`} width="6" height="6" patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="var(--label-band)" strokeWidth="2" />
          </pattern>
        </defs>
        {yt.map((t) => (
          <g key={t}>
            <line x1={x0} x2={x1} y1={sy(t)} y2={sy(t)} className="grid-line" />
            <text x={x0 - 8} y={sy(t)} dy="0.32em" textAnchor="end" className="axis-text">{yFormat(t)}</text>
          </g>
        ))}
        {xt.map((t) => (
          <text key={t} x={sx(t)} y={H - 6} textAnchor="middle" className="axis-text">{t}h</text>
        ))}
        {bands.map(([a, b]) => (
          <rect key={a} x={sx(a)} y={y0} width={Math.max(sx(b) - sx(a), 2)} height={y1 - y0}
            fill={`url(#${clipId}-hatch)`} />
        ))}
        {threshold && (
          <g>
            <line x1={x0} x2={x1} y1={sy(threshold.value)} y2={sy(threshold.value)} className="threshold-line" />
            <text x={x1} y={sy(threshold.value) - 5} textAnchor="end" className="axis-text">{threshold.label}</text>
          </g>
        )}
        <g clipPath={`url(#${clipId})`}>
          {paths.map((p) => (
            <g key={p.key}>
              <path d={p.d} fill="none" stroke={p.color} strokeWidth={2} strokeLinejoin="round"
                strokeLinecap="round" strokeDasharray={p.dashed ? '5 4' : undefined} />
              {p.dots.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={2.5} fill={p.color} />)}
            </g>
          ))}
        </g>
        {lane > 0 && visibleFlags.map((f, i) => (
          <rect key={i} x={sx(f.hour) - 1.5} y={y1 + 8} width={3} height={FLAG_LANE - 2} rx={1}
            className={`flag-tick flag-${f.kind} ${f.origin === 'simulated' ? 'flag-sim' : ''}`}>
            <title>{`${f.origin === 'simulated' ? 'Simulated: ' : ''}${f.kind} at ${f.hour}h — ${f.detail}`}</title>
          </rect>
        ))}
        {cursor != null && (
          <line x1={sx(cursor)} x2={sx(cursor)} y1={y0 - 4} y2={y1} className="cursor-line" />
        )}
        {hi != null && (
          <line x1={sx(hours[hi])} x2={sx(hours[hi])} y1={y0} y2={y1} className="hover-line" />
        )}
        <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0 + lane} fill="transparent"
          onPointerMove={onMove} onPointerLeave={() => setHover(null)} />
      </svg>
      {hi != null && (
        <div className="tooltip" style={{ left: Math.min(sx(hours[hi]) + 10, W - 170), top: 4 }}>
          <div className="tooltip-hour">Hour {hours[hi]}</div>
          {lines.map((l) => (
            <div key={l.key} className="tooltip-row">
              <span className="swatch" style={{ background: l.color }} />
              <span>{l.label}</span>
              <span className="tabular">{l.values[hi] == null ? 'no reading' : yFormat(l.values[hi] as number)}</span>
            </div>
          ))}
          {flags.filter((f) => f.hour === hours[hi]).map((f, i) => (
            <div key={i} className="tooltip-flag">{f.origin === 'simulated' ? 'Simulated ' : ''}{f.kind}: {f.detail}</div>
          ))}
        </div>
      )}
    </figure>
  )
}
