import {hosted} from './api/judgeAccess'
import { lazy, Suspense, useRef, useState, useSyncExternalStore } from 'react'
import { Dot, Icon, Pill } from './components/ui/kit'
import { AppStateProvider } from './state/AppState'
import { useApp } from './state/context'
import { ROUTES, type Route } from './state/load'
import { OverviewWorkspace } from './workspaces/overview/OverviewWorkspace'

const DataStudio = lazy(() => import('./workspaces/studio/DataStudio'))
const JudgeExperience = lazy(() => import('./workspaces/judge/JudgeExperience'))
const CoreWorkspace = lazy(() => import('./workspaces/core/CoreWorkspace').then(m => ({ default: m.CoreWorkspace })))
const EvidenceWorkspace = lazy(() => import('./workspaces/evidence/EvidenceWorkspace').then(m => ({ default: m.EvidenceWorkspace })))
const GuardWorkspace = lazy(() => import('./workspaces/guard/GuardWorkspace').then(m => ({ default: m.GuardWorkspace })))
const LabWorkspace = lazy(() => import('./workspaces/lab/LabWorkspace').then(m => ({ default: m.LabWorkspace })))
const MonitorWorkspace = lazy(() => import('./workspaces/monitor/MonitorWorkspace').then(m => ({ default: m.MonitorWorkspace })))

function onHashChange(update: () => void) {
  window.addEventListener('hashchange', update)
  return () => window.removeEventListener('hashchange', update)
}
const WORKSPACES: Record<Route, { name: string; title: string; description: string }> = {
  overview: { name: 'Overview', title: 'Research overview', description: 'What is running, what has been measured, and where to look next.' },
  studio: { name: 'Data Studio', title: 'Data Studio', description: 'Choose a calibration stay or build a synthetic history, then investigate its prediction.' },
  monitor: { name: 'Monitor', title: 'Patient replay', description: 'Replay a stay hour by hour and see how the model’s risk estimate evolves with the vital signs.' },
  guard: { name: 'Guard', title: 'Measurement integrity', description: 'Where the recorded measurements are missing, stale or unchanging, and which checks are active.' },
  core: { name: 'Core', title: 'Model intelligence', description: 'The selected model, how it was trained and calibrated, and how patients were kept apart.' },
  lab: { name: 'Lab', title: 'Sensor-failure laboratory', description: 'Simulate a failing sensor and see whether the risk estimate holds up.' },
  evidence: { name: 'Evidence', title: 'Scientific evidence', description: 'Dataset provenance, partitions, development results, methods and limitations.' },
}

export default function App() {
  return <AppStateProvider><Shell /></AppStateProvider>
}

function Shell() {
  const { route, go, theme, setTheme, model, connection } = useApp()
  const [collapsed, setCollapsed] = useState(false)
  const mobileNav = useRef<HTMLDialogElement>(null)
  const [judging, setJudging] = useState(false)
  const hash = useSyncExternalStore(onHashChange, () => window.location.hash)
  const ws = WORKSPACES[route]
  const online = connection === 'online'
  const ready = model.state === 'ready'

  const nav = (
    <nav aria-label="Workspaces" className="flex flex-col gap-1">
      {ROUTES.map((r) => (
        <a key={r} href={`#/${r}`} onClick={(e) => { e.preventDefault(); go(r); mobileNav.current?.close() }}
          aria-current={route === r ? 'page' : undefined} title={collapsed ? WORKSPACES[r].name : undefined}
          className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-[0.9375rem] font-medium transition-colors ${route === r
            ? 'bg-teal-wash text-teal-ink' : 'text-ink-muted hover:bg-sunken hover:text-ink'}`}>
          <Icon name={r} className="h-5 w-5 shrink-0" />
          <span className={collapsed ? 'lg:sr-only' : ''}>{WORKSPACES[r].name}</span>
        </a>
      ))}
    </nav>
  )

  return (
    <div className="min-h-screen lg:flex">
      <a href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus() }} className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">Skip to content</a>

      <aside className={`research-rail hidden shrink-0 border-r border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col ${collapsed ? 'lg:w-[76px]' : 'lg:w-[216px]'}`}>
        <div className={`flex items-center px-4 pt-5 pb-6 ${collapsed ? 'justify-center' : ''}`}>
          <Wordmark compact={collapsed} />
        </div>
        <div className="flex-1 px-3">{!collapsed && <p className="rail-label">Workspaces</p>}{nav}</div>
        <div className="space-y-2 px-3 pb-4">
          {!collapsed && <p className="t-small px-3">Research prototype. Not a clinically validated diagnostic system.</p>}
          <button type="button" onClick={() => setCollapsed((c) => !c)} aria-expanded={!collapsed}
            className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-sm text-ink-muted hover:bg-sunken hover:text-ink">
            <Icon name="collapse" className={`h-5 w-5 shrink-0 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
            <span className={collapsed ? 'sr-only' : ''}>{collapsed ? 'Expand navigation' : 'Collapse navigation'}</span>
          </button>
        </div>
      </aside>

      <dialog ref={mobileNav} className="mobile-menu" aria-label="Navigation">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close navigation" onClick={() => mobileNav.current?.close()} />
          <div className="relative h-full w-72 bg-surface p-4 shadow-xl">
            <div className="mb-6"><Wordmark /></div>
            {nav}
            <p className="t-small mt-6 px-3">Research prototype. Not a clinically validated diagnostic system.</p>
          </div>
        </dialog>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur">
          <div className="mx-auto flex max-w-[1360px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6 lg:px-10">
            <button type="button" className="rounded-lg p-2 text-ink-muted hover:bg-sunken lg:hidden" onClick={() => mobileNav.current?.showModal()} aria-label="Open navigation">
              <Icon name="menu" />
            </button>
            <div className="lg:hidden"><Wordmark compact /></div>
            <p className="instrument-label hidden lg:block">{hosted ? 'Synthetic research demo' : 'Research console'} <span className="mx-2 opacity-50">/</span> {ws.name}</p>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <Pill tone={online ? 'teal' : connection === 'checking' ? 'neutral' : 'alert'}
                title={online ? 'The research API responds' : 'The research API is unavailable'}>
                <Dot tone={online ? 'ok' : connection === 'checking' ? 'warn' : 'off'} />
                {online ? 'API connected' : connection === 'checking' ? 'Connecting' : 'API offline'}
              </Pill>
              <Pill tone={ready ? 'teal' : 'amber'} title={ready ? model.data.model_id : 'Model readiness has not been confirmed'}>
                <Dot tone={ready ? 'ok' : 'warn'} />{ready ? 'Model ready' : model.state === 'loading' ? 'Loading model' : 'Model unavailable'}
              </Pill>
              <span className="hidden sm:inline-flex"><Pill tone="neutral" title="Not a clinically validated diagnostic system">Research only</Pill></span>
              <button type="button" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
                className="rounded-lg p-2 text-ink-muted hover:bg-sunken hover:text-ink">
                <Icon name={theme === 'light' ? 'moon' : 'sun'} />
              </button>
            </div>
          </div>
        </header>

        <main data-workspace={route} id="main" tabIndex={-1} className="mx-auto max-w-[1360px] px-4 pt-6 pb-12 sm:px-6 lg:px-10">
          {route !== 'overview' && <div className="mb-5">
            <h1 className="t-display">{ws.title}</h1>
            <p className="prose-measure mt-2 text-[1.0625rem] text-ink-muted">{ws.description}</p>
          </div>}
          <Suspense fallback={<p role="status" className="surface p-6">Opening workspace…</p>}>
          {route === 'overview' && <OverviewWorkspace onJudge={() => setJudging(true)} onExperiment={() => { window.location.hash = '/lab/signature'; window.scrollTo(0, 0) }} />}
          {route === 'studio' && <DataStudio />}
          {route === 'monitor' && <MonitorWorkspace />}
          {route === 'guard' && <GuardWorkspace />}
          {route === 'core' && <CoreWorkspace />}
          {route === 'lab' && <LabWorkspace key={hash} {...(hash === '#/lab/signature' ? { presentation: 'signature' as const } : {})} />}
          {route === 'evidence' && <EvidenceWorkspace />}
          </Suspense>
        </main>
        {judging && <Suspense fallback={<p role="status" className="fixed bottom-4 right-4 surface p-3">Opening judge experience…</p>}>
          <JudgeExperience onClose={() => setJudging(false)}/>
        </Suspense>}
      </div>
    </div>
  )
}

function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#30223e"/>
        <path d="M4 8h5l7 13-3 5z" fill="#99e6c4"/><path d="m13 26 9-18h5L16 26z" fill="#c6b2f3"/><path d="m18 13 3-5 8 16h-5z" fill="#ffb69e"/>
      </svg>
      {compact ? <span className="sr-only">VITAL-X</span> : (
        <span className="leading-tight">
          <span className="block text-[1.24rem] font-bold tracking-[.06em]">VITAL-X</span>
          <span className="block text-[0.75rem] text-ink-muted">PRISM</span>
        </span>
      )}
    </span>
  )
}
