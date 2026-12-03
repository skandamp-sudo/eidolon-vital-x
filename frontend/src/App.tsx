import { useEffect, useState } from 'react'
import { api } from './api/client'
import { Dot, Icon, Pill } from './components/ui/kit'
import { AppStateProvider } from './state/AppState'
import { useApp } from './state/context'
import { ROUTES, useLoad, type Route } from './state/load'
import { CoreWorkspace } from './workspaces/core/CoreWorkspace'
import { EvidenceWorkspace } from './workspaces/evidence/EvidenceWorkspace'
import { GuardWorkspace } from './workspaces/guard/GuardWorkspace'
import { LabWorkspace } from './workspaces/lab/LabWorkspace'
import { MonitorWorkspace } from './workspaces/monitor/MonitorWorkspace'
import { OverviewWorkspace } from './workspaces/overview/OverviewWorkspace'

const WORKSPACES: Record<Route, { name: string; title: string; description: string }> = {
  overview: { name: 'Overview', title: 'Research overview', description: 'What is running, what has been measured, and where to look next.' },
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
  const { route, go, theme, setTheme, model } = useApp()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [health, recheck] = useLoad(api.health)
  useEffect(() => {
    const t = setInterval(recheck, 30000)
    return () => clearInterval(t)
  }, [recheck])
  const ws = WORKSPACES[route]
  const online = health.state === 'ready'
  const ready = model.state === 'ready'

  const nav = (
    <nav aria-label="Workspaces" className="flex flex-col gap-1">
      {ROUTES.map((r) => (
        <a key={r} href={`#/${r}`} onClick={(e) => { e.preventDefault(); go(r); setMobileOpen(false) }}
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
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">Skip to content</a>

      <aside className={`hidden shrink-0 border-r border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col ${collapsed ? 'lg:w-[76px]' : 'lg:w-64'}`}>
        <div className={`flex items-center px-4 pt-5 pb-6 ${collapsed ? 'justify-center' : ''}`}>
          <Wordmark compact={collapsed} />
        </div>
        <div className="flex-1 px-3">{nav}</div>
        <div className="space-y-2 px-3 pb-4">
          {!collapsed && <p className="t-small px-3">Research prototype. Not a clinically validated diagnostic system.</p>}
          <button type="button" onClick={() => setCollapsed((c) => !c)} aria-expanded={!collapsed}
            className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-sm text-ink-muted hover:bg-sunken hover:text-ink">
            <Icon name="collapse" className={`h-5 w-5 shrink-0 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
            <span className={collapsed ? 'sr-only' : ''}>{collapsed ? 'Expand navigation' : 'Collapse navigation'}</span>
          </button>
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />
          <div className="relative h-full w-72 bg-surface p-4 shadow-xl">
            <div className="mb-6"><Wordmark /></div>
            {nav}
            <p className="t-small mt-6 px-3">Research prototype. Not a clinically validated diagnostic system.</p>
          </div>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur">
          <div className="mx-auto flex max-w-[1360px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6 lg:px-10">
            <button type="button" className="rounded-lg p-2 text-ink-muted hover:bg-sunken lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
              <Icon name="menu" />
            </button>
            <div className="lg:hidden"><Wordmark compact /></div>
            <p className="t-label hidden lg:block">{ws.name}</p>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <Pill tone={online ? 'teal' : health.state === 'loading' ? 'neutral' : 'alert'}
                title={online ? 'The local API responds' : 'The local API at 127.0.0.1:8000 is not responding'}>
                <Dot tone={online ? 'ok' : health.state === 'loading' ? 'warn' : 'off'} />
                {online ? 'API connected' : health.state === 'loading' ? 'Connecting' : 'API offline'}
              </Pill>
              <Pill tone={ready ? 'teal' : 'amber'} title={ready ? model.data.model_id : 'No model is active'}>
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

        <main id="main" className="mx-auto max-w-[1360px] px-4 pt-8 pb-16 sm:px-6 lg:px-10">
          <div className="mb-8">
            <h1 className="t-display">{ws.title}</h1>
            <p className="prose-measure mt-2 text-[1.0625rem] text-ink-muted">{ws.description}</p>
          </div>
          {route === 'overview' && <OverviewWorkspace />}
          {route === 'monitor' && <MonitorWorkspace />}
          {route === 'guard' && <GuardWorkspace />}
          {route === 'core' && <CoreWorkspace />}
          {route === 'lab' && <LabWorkspace />}
          {route === 'evidence' && <EvidenceWorkspace />}
        </main>
      </div>
    </div>
  )
}

function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="var(--teal-deep)" />
        <path d="M5 18h5l3-8 4 13 3-9 2 4h5" fill="none" stroke="var(--canvas)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {compact ? <span className="sr-only">VITAL-X</span> : (
        <span className="leading-tight">
          <span className="block font-display text-[1.25rem] font-semibold tracking-tight">VITAL-X</span>
          <span className="block text-[0.75rem] text-ink-muted">Sepsis risk under sensor failure</span>
        </span>
      )}
    </span>
  )
}
