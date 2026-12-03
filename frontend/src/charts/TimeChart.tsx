import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { IntegrityFlag, Series } from '../api/types'
import { indexAt, reducedMotion, useWidth } from '../lib/format'

export type Line = { key: string; label: string; values: Series; color: string; dashed?: boolean; width?: number }

type Props = {
  title: string
  hours: number[]
  lines: Line[]
  height?: number
  yDomain?: [number, number]
  yFormat?: (v: number) => string
  threshold?: { value: number; label: string }
  /** dataset outcome label per hour, drawn in its own lane below the plot, never on it */
  outcome?: Series | null
  revealTo?: number
  cursor?: number
  flags?: IntegrityFlag[]
  compact?: boolean
  /** synchronized inspection across charts */
  onSelectHour?:(h:number)=>void
  hoverHour?: number | null
  onHoverHour?: (h: number | null) => void
  /** tween between consecutive datasets of equal length; the last frame is the exact data */
  animate?: boolean
}

const PAD = { l: 52, r: 16, t: 12, b: 26 }
const FLAG_LANE = 12
const OUTCOME_LANE = 18

function niceDomain(vals: number[], pad = 0.1): [number, number] {
  if (!vals.length) return [0, 1]
  let lo = Math.min(...vals)
  let hi = Math.max(...vals)
  if (lo === hi) { lo -= 1; hi += 1 }
  const d = (hi - lo) * pad
  return [lo - d, hi + d]
}

function ticks([lo, hi]: [number, number], n: number): number[] {
  const step = (hi - lo) / Math.max(n, 1)
  const mag = 10 ** Math.floor(Math.log10(step))
  const nice = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((m) => m >= step) ?? step
  const out: number[] = []
  for (let v = Math.ceil(lo / nice) * nice; v <= hi + 1e-9; v += nice) out.push(+v.toFixed(10))
  return out
}

/** Tween numeric series from the previous dataset to the new one (same shape only).
 *  Callers that animate must pass memoized `lines`, or every render restarts the tween. */
function useTweened(lines: Line[], enabled: boolean): Line[] {
  const [frame, setFrame] = useState<Line[]>(lines)
  const prev = useRef<Line[]>(lines)
  useEffect(() => {
    if (!enabled) return
    const from = prev.current
    prev.current = lines
    const same = from.length === lines.length && from.every((l, i) => l.values.length === lines[i].values.length)
    const instant = !same || reducedMotion()
    let raf = 0
    const t0 = performance.now()
    const step = (now: number) => {
      const k = instant ? 1 : Math.min((now - t0) / 450, 1)
      const e = 1 - (1 - k) ** 3
      setFrame(lines.map((l, i) => ({
        ...l,
        values: l.values.map((v, j) => {
          const a = from[i].values[j]
          return v == null || a == null ? v : a + (v - a) * e
        }),
      })))
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [lines, enabled])
  // until the first frame of a new dataset lands, show the data itself
  const fits = frame.length === lines.length && frame.every((l, i) => l.values.length === lines[i].values.length)
  return enabled && fits ? frame : lines
}

export function TimeChart({
  title, hours, lines: rawLines, height = 200, yDomain, yFormat = (v) => v.toFixed(1), threshold, outcome,
  revealTo, cursor, flags = [], compact = false, hoverHour, onHoverHour, onSelectHour, animate = false,
}: Props) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [localHover, setLocalHover] = useState<number | null>(null)
  const clipId = useId().replace(/:/g, '')
  const lines = useTweened(rawLines, animate)
  const flagLane = flags.length ? FLAG_LANE + 6 : 0
  const outLane = outcome ? OUTCOME_LANE + 8 : 0
  const W = Math.max(width, 260)
  const H = height + flagLane + outLane
  const x0 = PAD.l, x1 = W - PAD.r, y0 = PAD.t, y1 = height - PAD.b
  const last = revealTo == null ? hours.length - 1 : indexAt(hours, revealTo)

  const [dLo, dHi] = useMemo(() => {
    if (yDomain) return yDomain
    const vals = rawLines.flatMap((l) => l.values.filter((v): v is number => v != null))
    if (threshold) vals.push(threshold.value)
    return niceDomain(vals)
  }, [rawLines, yDomain, threshold])

  const hMin = hours[0] ?? 1
  const hMax = Math.max(hours[hours.length - 1] ?? 2, hMin + 1)
  const sx = (h: number) => x0 + ((h - hMin) / (hMax - hMin)) * (x1 - x0)
  const sy = (v: number) => y1 - ((Math.min(Math.max(v, dLo), dHi) - dLo) / (dHi - dLo)) * (y1 - y0)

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
  if (outcome) {
    let start: number | null = null
    outcome.forEach((v, i) => {
      if (i > last) return
      if (v === 1 && start == null) start = hours[i]
      if (v !== 1 && start != null) { bands.push([start, hours[i - 1]]); start = null }
    })
    if (start != null) bands.push([start, hours[Math.min(last, hours.length - 1)]])
  }

  const hover = hoverHour !== undefined ? hoverHour : localHover
  const hi = hover == null ? null : indexAt(hours, hover)
  const hiOk = hi != null && hi >= 0 && hi <= last ? hi : null
  const setHover = (h: number | null) => { setLocalHover(h); onHoverHour?.(h) }

  function pointedHour(e: React.MouseEvent<SVGRectElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const h = hMin + ((e.clientX - rect.left) / rect.width) * (hMax - hMin)
    return Math.round(Math.min(Math.max(h, hMin), hMax))
  }

  const yt = ticks([dLo, dHi], compact ? 3 : 4).filter((t) => t >= dLo && t <= dHi)
  const xt = ticks([hMin, hMax], Math.max(2, Math.floor((x1 - x0) / 96))).filter((t) => t >= hMin && t <= hMax)
  const visibleFlags = flags.filter((f) => revealTo == null || f.hour <= revealTo)
  const flagY = y1 + PAD.b - 4
  const outY = y1 + PAD.b + flagLane + 2

  return (
    <figure className="chart" ref={ref}>
      <figcaption className="sr-only">{title}</figcaption>
      <svg width={W} height={H} role="img" aria-label={title} className="block select-none">
        <defs>
          <clipPath id={clipId}><rect x={x0 - 3} y={y0 - 6} width={x1 - x0 + 6} height={y1 - y0 + 12} /></clipPath>
        </defs>
        {yt.map((t) => (
          <g key={`y${t}`}>
            <line x1={x0} x2={x1} y1={sy(t)} y2={sy(t)} className="grid-line" />
            <text x={x0 - 10} y={sy(t)} dy="0.32em" textAnchor="end" className="axis-text">{yFormat(t)}</text>
          </g>
        ))}
        {xt.map((t) => (
          <text key={`x${t}`} x={sx(t)} y={y1 + 18} textAnchor="middle" className="axis-text">{t} h</text>
        ))}
        {threshold && (
          <g>
            <line x1={x0} x2={x1} y1={sy(threshold.value)} y2={sy(threshold.value)} className="threshold-line" />
            <text x={x1 - 2} y={sy(threshold.value) - 6} textAnchor="end" className="axis-text" style={{ fill: 'var(--alert)' }}>{threshold.label}</text>
          </g>
        )}
        <g clipPath={`url(#${clipId})`}>
          {paths.map((p) => (
            <g key={p.key}>
              <path d={p.d} fill="none" stroke={p.color} strokeWidth={p.width ?? 2.25} strokeLinejoin="round"
                strokeLinecap="round" strokeDasharray={p.dashed ? '6 5' : undefined} />
              {p.dots.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={3} fill={p.color} />)}
            </g>
          ))}
        </g>
        {flagLane > 0 && (
          <g>
            <line x1={x0} x2={x1} y1={flagY + FLAG_LANE / 2} y2={flagY + FLAG_LANE / 2} className="grid-line" />
            {visibleFlags.map((f, i) => (
              <rect key={i} x={sx(f.hour) - 2} y={flagY} width={4} height={FLAG_LANE} rx={1.5}
                className={`flag-${f.kind} ${f.origin === 'simulated' ? 'flag-sim' : ''}`}>
                <title>{`${f.origin === 'simulated' ? 'Simulated: ' : ''}${f.kind} at ${f.hour} h: ${f.detail}`}</title>
              </rect>
            ))}
          </g>
        )}
        {outcome && (
          <g>
            <text x={x0 - 10} y={outY + OUTCOME_LANE / 2} dy="0.32em" textAnchor="end" className="axis-text" style={{ fill: 'var(--outcome)' }}>label</text>
            <rect x={x0} y={outY} width={x1 - x0} height={OUTCOME_LANE} rx={4} fill="var(--outcome-wash)" />
            {bands.map(([a, b]) => (
              <rect key={a} x={sx(a)} y={outY} width={Math.max(sx(b) - sx(a), 3)} height={OUTCOME_LANE} rx={4} fill="var(--outcome)" opacity={0.85} />
            ))}
          </g>
        )}
        {cursor != null && <line x1={sx(cursor)} x2={sx(cursor)} y1={y0 - 6} y2={y1} className="cursor-line" />}
        {hiOk != null && <line x1={sx(hours[hiOk])} x2={sx(hours[hiOk])} y1={y0} y2={y1} className="hover-line" />}
        {hiOk != null && paths.map((p) => {
          const v = lines.find((l) => l.key === p.key)?.values[hiOk]
          return v == null ? null : <circle key={`h${p.key}`} cx={sx(hours[hiOk])} cy={sy(v)} r={4} fill="var(--surface)" stroke={p.color} strokeWidth={2} />
        })}
        <rect x={x0} y={y0} width={x1 - x0} height={H - y0} fill="transparent"
          onPointerMove={e=>setHover(pointedHour(e))} onClick={e=>onSelectHour?.(pointedHour(e))} onPointerLeave={() => setHover(null)} />
      </svg>
      {hiOk != null && (
        <div className="tooltip" style={{ left: Math.min(sx(hours[hiOk]) + 12, W - 190), top: 2 }}>
          <div className="t-small mb-1">Hour {hours[hiOk]}</div>
          {rawLines.map((l) => (
            <div key={l.key} className="tooltip-row">
              <span className="swatch" style={{ background: l.color }} />
              <span>{l.label}</span>
              <span className="tabular font-medium">{l.values[hiOk] == null ? 'not recorded' : yFormat(l.values[hiOk] as number)}</span>
            </div>
          ))}
          {outcome && <div className="mt-1 text-[12px]" style={{ color: 'var(--outcome)' }}>Dataset label: {outcome[hiOk] === 1 ? 'positive' : 'negative'}</div>}
          {flags.filter((f) => f.hour === hours[hiOk]).map((f, i) => (
            <div key={i} className="mt-1 text-[12px] text-amber-ink">{f.origin === 'simulated' ? 'Simulated ' : ''}{f.kind}: {f.detail}</div>
          ))}
        </div>
      )}
    </figure>
  )
}
