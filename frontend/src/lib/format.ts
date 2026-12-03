import { useEffect, useRef, useState } from 'react'

export const UNITS: Record<string, string> = {
  HR: 'bpm', O2Sat: '%', Temp: '°C', SBP: 'mmHg', MAP: 'mmHg', Resp: '/min',
}
export const NAMES: Record<string, string> = {
  HR: 'Heart rate', O2Sat: 'Oxygen saturation', Temp: 'Temperature', SBP: 'Systolic pressure', MAP: 'Mean arterial pressure',
  Resp: 'Respiration',
}

/** Risk as a percentage. Small calibrated probabilities need a decimal to be honest. */
export function pct(p: number | null | undefined, digits?: number): string {
  if (p == null || !Number.isFinite(p)) return 'Unavailable'
  const v = p * 100
  return `${v.toFixed(digits ?? (v < 10 ? 2 : 1))}%`
}

export const fixed = (v: number | null | undefined, d = 3) => (v == null || !Number.isFinite(v) ? '—' : v.toFixed(d))

export function num(v: number | null | undefined, digits = 1): string {
  return v == null || !Number.isFinite(v) ? 'no reading' : v.toFixed(digits)
}

/** Index of the row recorded at `hour`, or the last row before it. */
export function indexAt(hours: number[], hour: number): number {
  let i = -1
  for (let k = 0; k < hours.length && hours[k] <= hour; k++) i = k
  return i
}

/** Width of an element, tracked with ResizeObserver, for responsive SVG charts. */
export function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
