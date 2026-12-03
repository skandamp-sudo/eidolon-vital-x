import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../api/client'

export type Load<T> = { state: 'loading' } | { state: 'error'; message: string; status: number } | { state: 'ready'; data: T }
export type Route = 'overview' | 'monitor' | 'guard' | 'core' | 'lab' | 'evidence' | 'studio'
export type Theme = 'light' | 'dark'
export const ROUTES: Route[] = ['overview', 'monitor', 'guard', 'core', 'lab', 'evidence', 'studio']

export const errorOf = (e: unknown) => ({
  state: 'error' as const,
  message: e instanceof ApiError ? e.message : 'Unexpected error.',
  status: e instanceof ApiError ? e.status : -1,
})

/** One-shot request with loading and error state; `reload` repeats it. */
export function useLoad<T>(fetcher: (signal:AbortSignal) => Promise<T>, deps: unknown[] = [], delayMs=0): [Load<T>, () => void] {
  const [n, setN] = useState(0)
  const [res, setRes] = useState<{ key: number; deps: unknown[]; load: Load<T> } | null>(null)
  useEffect(() => {
    let live = true
    const controller=new AbortController()
    const run=()=>fetcher(controller.signal).then((data) => live && setRes({ key: n, deps, load: { state: 'ready', data } }),
      (e) => live && setRes({ key: n, deps, load: errorOf(e) }))
    const timer=delayMs?setTimeout(run,delayMs):undefined
    if(!delayMs)void run()
    return () => { live=false;clearTimeout(timer);controller.abort() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n,delayMs, ...deps])
  const load: Load<T> = res && res.key === n && res.deps.length === deps.length && deps.every((d, i) => Object.is(d, res.deps[i])) ? res.load : { state: 'loading' }
  return [load, useCallback(() => setN((k) => k + 1), [])]
}
