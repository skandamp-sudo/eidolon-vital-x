import type { ReactNode } from 'react'

/* Small, token-driven building blocks shared by every workspace. */

type IconName = 'overview' | 'monitor' | 'guard' | 'core' | 'lab' | 'evidence' | 'sun' | 'moon' | 'menu'
  | 'play' | 'pause' | 'reset' | 'chevron' | 'collapse' | 'info' | 'check' | 'alert' | 'flask'

const PATHS: Record<IconName, string> = {
  overview: 'M4 5h7v6H4zM13 5h7v3h-7zM13 10h7v9h-7zM4 13h7v6H4z',
  monitor: 'M3 13h4l2.5-6 4 11 3-8 1.5 3H21',
  guard: 'M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z M9 12l2 2 4-4',
  core: 'M12 3v4M12 17v4M3 12h4M17 12h4M7 7h10v10H7z',
  lab: 'M9 3h6M10 3v6L5 19a1.5 1.5 0 001.3 2h11.4a1.5 1.5 0 001.3-2l-5-10V3M7.5 15h9',
  evidence: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7M9 9h3',
  sun: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z',
  menu: 'M4 7h16M4 12h16M4 17h16',
  play: 'M8 5l11 7-11 7z',
  pause: 'M8 5h3v14H8zM13 5h3v14h-3z',
  reset: 'M4 12a8 8 0 108-8 8 8 0 00-6 2.7M4 4v4h4',
  chevron: 'M9 6l6 6-6 6',
  collapse: 'M15 6l-6 6 6 6',
  info: 'M12 8h.01M11 12h1v5h1M12 3a9 9 0 100 18 9 9 0 000-18z',
  check: 'M5 12l5 5 9-10',
  alert: 'M12 4l9 16H3zM12 10v4M12 17h.01',
  flask: 'M9 3h6M10 3v6L5 19a1.5 1.5 0 001.3 2h11.4a1.5 1.5 0 001.3-2l-5-10V3',
}

export function Icon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
  const filled = name === 'play' || name === 'pause'
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  )
}

export function Button({ children, onClick, variant = 'secondary', disabled, type = 'button', label, pressed, className = '' }: {
  children: ReactNode; onClick?: () => void; variant?: 'primary' | 'secondary' | 'quiet'; disabled?: boolean
  type?: 'button' | 'submit'; label?: string; pressed?: boolean; className?: string
}) {
  const base = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-[0.9375rem] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50'
  const v = {
    primary: 'bg-teal-deep text-canvas hover:bg-teal-ink dark:bg-teal dark:text-sunken dark:hover:bg-teal-ink',
    secondary: 'border border-line-strong bg-surface text-ink hover:border-teal hover:text-teal-ink',
    quiet: 'text-ink-muted hover:bg-sunken hover:text-ink',
  }[variant]
  return (
    <button type={type} onClick={onClick} disabled={disabled} aria-label={label} aria-pressed={pressed}
      className={`${base} ${v} ${className}`}>{children}</button>
  )
}

export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-lg border border-line bg-sunken p-1">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={`min-h-9 rounded-md px-3 text-sm font-medium transition-colors ${value === o.value
            ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'}`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Pill({ tone = 'neutral', children, title }: {
  tone?: 'neutral' | 'teal' | 'amber' | 'alert' | 'outcome'; children: ReactNode; title?: string
}) {
  const t = {
    neutral: 'border-line-strong text-ink-muted',
    teal: 'border-teal/40 bg-teal-wash text-teal-ink',
    amber: 'border-amber/50 bg-amber-wash text-amber-ink',
    alert: 'border-alert/40 bg-alert-wash text-alert',
    outcome: 'border-outcome/40 bg-outcome-wash text-outcome',
  }[tone]
  return <span title={title} className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.8125rem] font-medium ${t}`}>{children}</span>
}

export function Dot({ tone }: { tone: 'ok' | 'warn' | 'off' }) {
  const c = { ok: 'bg-teal', warn: 'bg-amber', off: 'bg-alert' }[tone]
  return <span aria-hidden="true" className={`inline-block h-2 w-2 rounded-full ${c}`} />
}

export function Notice({ tone, title, children }: { tone: 'synthetic' | 'amber' | 'info' | 'alert'; title?: string; children: ReactNode }) {
  const t = {
    synthetic: 'border-amber/50 bg-amber-wash',
    amber: 'border-amber/50 bg-amber-wash',
    info: 'border-line bg-sunken',
    alert: 'border-alert/40 bg-alert-wash',
  }[tone]
  return (
    <div className={`rounded-xl border px-4 py-3 text-[0.9375rem] ${t}`} role={tone === 'alert' ? 'alert' : undefined}>
      {title && <p className="font-semibold">{title}</p>}
      <div className={title ? 'mt-0.5 text-ink-muted' : ''}>{children}</div>
    </div>
  )
}

export function Metric({ label, value, note, emphasis }: { label: string; value: ReactNode; note?: ReactNode; emphasis?: boolean }) {
  return (
    <div>
      <dt className="t-label">{label}</dt>
      <dd className={`t-figure mt-0.5 ${emphasis ? 'text-3xl' : 'text-xl'}`}>{value}</dd>
      {note && <dd className="t-small mt-0.5">{note}</dd>}
    </div>
  )
}

export function Section({ title, description, actions, children, id }: {
  title: string; description?: ReactNode; actions?: ReactNode; children: ReactNode; id?: string
}) {
  return (
    <section aria-labelledby={id} className="fade-in">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id={id} className="t-heading">{title}</h2>
          {description && <p className="t-small prose-measure mt-1">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}

export function Skeleton({ className = 'h-40' }: { className?: string }) {
  return <div aria-hidden="true" className={`skeleton ${className}`} />
}

export function EmptyState({ title, body, action }: { title: string; body: ReactNode; action?: ReactNode }) {
  return (
    <div className="surface mx-auto my-8 max-w-xl p-8 text-center">
      <p className="t-heading">{title}</p>
      <p className="t-small mx-auto mt-2 max-w-md text-[0.9375rem]">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function LoadError({ message, status, onRetry }: { message: string; status?: number; onRetry?: () => void }) {
  const hint = status === 0
    ? 'Start the API: cd backend && VITALX_ACTIVE_MODEL=<model id> PYTHONPATH=src uv run uvicorn vitalx.api.app:app --app-dir src --host 127.0.0.1 --port 8000'
    : status === 503 ? 'The service is up but a prerequisite is missing (model, dataset or results).' : undefined
  return (
    <EmptyState title="This view could not load" body={<>{message}{hint && <span className="mt-2 block font-mono text-xs">{hint}</span>}</>}
      action={onRetry && <Button onClick={onRetry}><Icon name="reset" className="h-4 w-4" />Try again</Button>} />
  )
}
