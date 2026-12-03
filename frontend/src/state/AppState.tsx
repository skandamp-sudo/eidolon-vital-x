import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from '../api/client'
import type { ActiveModel, Timeline } from '../api/types'
import { AppCtx, type Ctx } from './context'
import { errorOf, ROUTES, useLoad, type Load, type Route, type Theme } from './load'

import {useInvestigation} from './investigation'

function readRoute(): Route {
  const r = window.location.hash.replace(/^#\/?/, '').split('/')[0] as Route
  return ROUTES.includes(r) ? r : 'overview'
}

function readTheme(): Theme {
  try {
    const t = localStorage.getItem('vx-theme')
    if (t === 'light' || t === 'dark') return t
  } catch { /* storage unavailable */ }
  return 'light'
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const investigation=useInvestigation()
  const [route, setRoute] = useState<Route>(readRoute)
  const [theme, setThemeState] = useState<Theme>(readTheme)
  const [probe, setProbe] = useState<{ connection: Ctx['connection']; model: Load<ActiveModel> }>({
    connection: 'checking', model: { state: 'loading' },
  })
  const [attempt, setAttempt] = useState(0)
  const reloadModel = useCallback(() => setAttempt((n) => n + 1), [])
  useEffect(() => {
    let live = true
    let timer: ReturnType<typeof setTimeout>
    async function check() {
      try {
        const data = await api.model()
        if (live) setProbe({ connection: 'online', model: { state: 'ready', data } })
      } catch (e) {
        const reachable = await api.health().then((h) => h.status === 'ok', () => false)
        if (live) setProbe({ connection: reachable ? 'online' : 'offline', model: errorOf(e) })
      }
      if (live) timer = setTimeout(check, 30000)
    }
    void check()
    return () => { live = false; clearTimeout(timer) }
  }, [attempt])
  const { model, connection } = probe
  const [patients, reloadPatients] = useLoad(api.patients)
  const [chosen, setChosen] = useState<string | null>(null)
  const [loaded, setLoaded] = useState<{ ref: string; modelId: string; attempt: number; load: Load<Timeline> } | null>(null)
  const [hour, setHour] = useState(1)

  useEffect(() => {
    const on = () => setRoute(readRoute())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])

  const selected = chosen ?? (patients.state === 'ready' ? patients.data.synthetic[1]?.patient_ref ?? null : null)
  const modelId = model.state === 'ready' ? model.data.model_id : null

  useEffect(() => {
    if (!modelId || !selected) return
    let live = true
    const controller=new AbortController()
    api.timeline(modelId, selected, controller.signal).then((data) => {
      if (!live) return
      setLoaded({ ref: selected, modelId, attempt, load: { state: 'ready', data } })
      setHour(data.hours[data.hours.length - 1] ?? 1)
    }, (e) => live && setLoaded({ ref: selected, modelId, attempt, load: errorOf(e) }))
    return () => { live = false; controller.abort() }
  }, [modelId, selected, attempt])

  const value = useMemo<Ctx>(() => ({
    ...investigation, route,
    go: (r) => { window.location.hash = `/${r}`; setRoute(r); window.scrollTo({ top: 0 }) },
    theme,
    setTheme: (t) => { setThemeState(t); try { localStorage.setItem('vx-theme', t) } catch { /* ignore */ } },
    model, connection, patients,
    reloadAll: () => { reloadModel(); reloadPatients() },
    selected, select: ref=>{if(ref!==selected){investigation.setPlaying(false);setChosen(ref)}},
    timeline: loaded && loaded.ref === selected && loaded.modelId === modelId && loaded.attempt === attempt ? loaded.load : selected && modelId ? { state: 'loading' } : null,
    hour, setHour,
  }), [investigation, route, theme, model, connection, patients, reloadModel, reloadPatients, selected, loaded, modelId, attempt, hour])

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}
