import { createContext, useContext } from 'react'
import type { ActiveModel, PatientList, StabilityReport, Timeline } from '../api/types'
import type { Load, Route, Theme } from './load'

export type Ctx = {
  route: Route; go: (r: Route) => void
  theme: Theme; setTheme: (t: Theme) => void
  connection: 'checking' | 'online' | 'offline'
  model: Load<ActiveModel>; patients: Load<PatientList>; reloadAll: () => void
  selected: string | null; select: (ref: string) => void
  lastExperiment: StabilityReport | null; setLastExperiment: (report: StabilityReport | null) => void
  timeline: Load<Timeline> | null
  hour: number; setHour: (h: number) => void
}

export const AppCtx = createContext<Ctx | null>(null)

export function useApp(): Ctx {
  const c = useContext(AppCtx)
  if (!c) throw new Error('useApp outside AppStateProvider')
  return c
}
