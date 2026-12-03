import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../api/client'

export type Load<T> = { state: 'loading' } | { state: 'error'; message: string; status: number } | { state: 'ready'; data: T }
export type Route = 'overview' | 'monitor' | 'guard' | 'core' | 'lab' | 'evidence'
export type Theme = 'light' | 'dark'
export const ROUTES: Route[] = ['overview', 'monitor', 'guard', 'core', 'lab', 'evidence']

export const errorOf = (e: unknown) => ({
  state: 'error' as const,
  message: e instanceof ApiError ? e.message : 'Unexpected error.',
  status: e instanceof ApiError ? e.status : -1,
})

/** One-shot request with loading and error state; `reload` repeats it. */
export function useLoad<T>(fetcher: () => Promise<T>, deps: unknown[] = []): [Load<T>, () => void] {
  const [n, setN] = useState(0)
  const [res, setRes] = useState<{ key: number; deps: unknown[]; load: Load<T> } | null>(null)
  useEffect(() => {
    let live = true
    fetcher().then((data) => live && setRes({ key: n, deps, load: { state: 'ready', data } }),
      (e) => live && setRes({ key: n, deps, load: errorOf(e) }))
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, ...deps])
  const load: Load<T> = res && res.key === n && res.deps.length === deps.length && deps.every((d, i) => Object.is(d, res.deps[i])) ? res.load : { state: 'loading' }
  return [load, useCallback(() => setN((k) => k + 1), [])]
}
