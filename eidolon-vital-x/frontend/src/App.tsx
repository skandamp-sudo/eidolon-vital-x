import { useEffect, useState } from 'react'

// Phase 0 shell. Each workspace gets its own folder under src/workspaces/ as it is built.
const WORKSPACES = [
  { id: 'monitor', name: 'VITAL MONITOR', purpose: 'ICU patient replay, vital trends, temporal risk' },
  { id: 'guard', name: 'VITAL GUARD', purpose: 'Missingness, staleness, implausible readings' },
  { id: 'core', name: 'VITAL CORE', purpose: 'Temporal model, probabilities, calibration' },
  { id: 'lab', name: 'VITAL LAB', purpose: 'Controlled sensor-fault injection and sensitivity' },
  { id: 'evidence', name: 'VITAL EVIDENCE', purpose: 'Reproducible results, baselines, limitations' },
] as const

type Health = { status: string } | null

export default function App() {
  const [health, setHealth] = useState<Health>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setHealth)
      .catch(() => setError(true))
  }, [])

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-8">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-wide">EIDOLON VITAL-X</h1>
        <p className="text-sm text-slate-400">
          Sensor-failure-aware early sepsis risk assessment. Research prototype, not a clinically
          validated diagnostic system.
        </p>
        <p className="mt-2 text-xs text-slate-500">
          Backend: {health ? health.status : error ? 'unreachable' : 'checking…'}
        </p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {WORKSPACES.map((w) => (
          <li key={w.id} className="rounded-lg border border-slate-800 bg-slate-900 p-4">
            <h2 className="text-sm font-semibold">{w.name}</h2>
            <p className="mt-1 text-xs text-slate-400">{w.purpose}</p>
          </li>
        ))}
      </ul>
    </main>
  )
}
