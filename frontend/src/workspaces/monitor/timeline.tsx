import type { ReactNode } from 'react'
import type { Timeline } from '../../api/types'
import { LoadError, Skeleton } from '../../components/ui/kit'
import { useApp } from '../../state/context'

/** Shared by Monitor, Guard and Lab: the selected patient's timeline, or the view to show instead. */
export function useTimeline(): { tl: Timeline | null; fallback: ReactNode } {
  const { timeline, model, reloadAll } = useApp()
  if (model.state === 'error') return { tl: null, fallback: <LoadError message={model.message} status={model.status} onRetry={reloadAll} /> }
  if (model.state === 'loading' || !timeline || timeline.state === 'loading')
    return { tl: null, fallback: <div className="space-y-6" aria-busy="true"><Skeleton className="h-14" /><Skeleton className="h-80" /><Skeleton className="h-56" /></div> }
  if (timeline.state === 'error') return { tl: null, fallback: <LoadError message={timeline.message} status={timeline.status} onRetry={reloadAll} /> }
  return { tl: timeline.data, fallback: null }
}

/** Last recorded value at or before row i, and its age in hours. */
export function lastRecorded(values: (number | null)[], hours: number[], i: number): { v: number; age: number } | null {
  for (let k = i; k >= 0; k--) if (values[k] != null) return { v: values[k] as number, age: hours[i] - hours[k] }
  return null
}

