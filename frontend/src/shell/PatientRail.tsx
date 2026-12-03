import type { PatientList } from '../api/types'

type Load<T> = { state: 'loading' } | { state: 'error'; message: string } | { state: 'ready'; data: T }
type Props = {
  patients: Load<PatientList>
  selected: string | null
  onSelect: (ref: string) => void
  onRetry: () => void
}

const item = (active: boolean) =>
  `w-full rounded-md px-3 py-2 text-left text-sm ${active
    ? 'bg-graphite-2 text-ink shadow-[inset_2px_0_0_var(--color-cyan)]' : 'text-ink-muted hover:bg-graphite-2 hover:text-ink'}`

export function PatientRail({ patients, selected, onSelect, onRetry }: Props) {
  return (
    <aside aria-label="Patients" className="border-b border-rule bg-graphite lg:w-72 lg:shrink-0 lg:border-r lg:border-b-0">
      <div className="max-h-72 overflow-y-auto p-3 lg:sticky lg:top-0 lg:max-h-screen">
        {patients.state === 'loading' && <p className="p-2 text-sm text-ink-muted">Loading patients…</p>}
        {patients.state === 'error' && (
          <div className="p-2 text-sm">
            <p className="text-amber">{patients.message}</p>
            <button type="button" onClick={onRetry} className="mt-2 underline">Retry</button>
          </div>
        )}
        {patients.state === 'ready' && (
          <>
            <h2 className="px-2 pt-1 text-sm font-semibold">Synthetic cases</h2>
            <p className="px-2 pb-2 text-xs text-ink-muted">Generated for demonstration, not real patients.</p>
            <ul className="space-y-1">
              {patients.data.synthetic.map((p) => (
                <li key={p.patient_ref}>
                  <button type="button" className={item(selected === p.patient_ref)}
                    aria-pressed={selected === p.patient_ref} onClick={() => onSelect(p.patient_ref)}>
                    <span className="block font-medium text-ink">{p.title}</span>
                    <span className="block text-xs">{p.patient_ref}, {p.hours} h, synthetic</span>
                  </button>
                </li>
              ))}
            </ul>
            <h2 className="mt-5 px-2 text-sm font-semibold">Historical replay</h2>
            <p className="px-2 pb-2 text-xs text-ink-muted">{patients.data.note}</p>
            {patients.data.historical.length === 0 ? (
              <p className="px-2 text-sm text-ink-muted">
                No prepared dataset on this computer. Run the data pipeline to replay historical stays.
              </p>
            ) : (
              <ul className="space-y-1">
                {patients.data.historical.map((p) => (
                  <li key={p.patient_ref}>
                    <button type="button" className={item(selected === p.patient_ref)}
                      aria-pressed={selected === p.patient_ref} onClick={() => onSelect(p.patient_ref)}>
                      <span className="tabular block text-ink">{p.patient_ref}</span>
                      <span className="block text-xs">
                        Hospital {p.hospital}, {p.hours} h, dataset label {p.dataset_label_positive ? 'positive' : 'negative'}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </aside>
  )
}
