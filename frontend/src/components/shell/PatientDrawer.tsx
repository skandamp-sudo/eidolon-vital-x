import {hosted} from '../../api/judgeAccess'
import { useEffect, useRef, useState } from 'react'
import { useApp } from '../../state/context'
import { Button, Icon, Pill, Segmented, Skeleton } from '../ui/kit'

/** Patient selection: a modal drawer (native <dialog>: Escape closes it, focus is contained). */
export function PatientPicker() {
  const { patients, selected, select, timeline } = useApp()
  const ref = useRef<HTMLDialogElement>(null)
  const [tab, setTab] = useState<'synthetic' | 'historical'>('synthetic')
  const current = timeline?.state === 'ready' ? timeline.data : null
  const synth = patients.state === 'ready' ? patients.data.synthetic.find((p) => p.patient_ref === selected) : undefined

  useEffect(() => {
    const d = ref.current
    if (!d) return
    const close = (e: MouseEvent) => { if (e.target === d) d.close() } // click on backdrop
    d.addEventListener('click', close)
    return () => d.removeEventListener('click', close)
  }, [])

  const choose = (ref_: string) => { select(ref_); ref.current?.close() }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0">
          <p className="t-label">Patient</p>
          <p className="t-figure truncate text-lg">{synth ? synth.title : selected ?? 'None selected'}</p>
        </div>
        {current && (
          current.source === 'synthetic'
            ? <Pill tone="amber" title="Generated case, not a real patient">Synthetic case</Pill>
            : <Pill tone="neutral" title="PhysioNet/CinC 2019 calibration partition">Historical replay</Pill>
        )}
        <Button onClick={() => ref.current?.showModal()}>Change patient</Button>
      </div>

      <dialog ref={ref} aria-labelledby="pd-title"
        className="m-0 ml-auto h-full max-h-none w-full max-w-md overflow-hidden border-l border-line bg-surface p-0 text-ink backdrop:bg-black/40">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 id="pd-title" className="t-heading">Choose a patient</h2>
            <Button variant="quiet" label="Close" onClick={() => ref.current?.close()}>Close</Button>
          </div>
          <div className="px-5 pt-4">
            {hosted ? <p>Synthetic research cases</p> : <Segmented label="Case source" value={tab} onChange={setTab}
              options={[{ value: 'synthetic', label: 'Synthetic' }, { value: 'historical', label: 'Historical' }]} />}
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {patients.state === 'loading' && <div className="space-y-2"><Skeleton className="h-16" /><Skeleton className="h-16" /></div>}
            {patients.state === 'error' && <p className="text-alert">{patients.message}</p>}
            {patients.state === 'ready' && tab === 'synthetic' && (
              <>
                <p className="t-small mb-3">Generated for demonstration. Not real patients and not clinical patterns.</p>
                <ul className="space-y-2">
                  {patients.data.synthetic.map((p) => (
                    <li key={p.patient_ref}>
                      <button type="button" onClick={() => choose(p.patient_ref)} aria-current={selected === p.patient_ref}
                        className={`w-full rounded-xl border p-4 text-left transition-colors ${selected === p.patient_ref ? 'border-teal bg-teal-wash' : 'border-line hover:border-line-strong'}`}>
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-semibold">{p.title}</span><span className="t-small tabular">{p.hours} h</span>
                        </span>
                        <span className="t-small mt-1 block">{p.description}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {patients.state === 'ready' && tab === 'historical' && (
              <>
                <p className="t-small mb-3">{patients.data.note} The dataset label is the published outcome annotation, shown for research replay only.</p>
                {patients.data.historical.length === 0 ? (
                  <p className="t-small">No prepared dataset on this computer. Synthetic cases still work.</p>
                ) : (
                  <ul className="divide-y divide-line rounded-xl border border-line">
                    {patients.data.historical.map((p) => (
                      <li key={p.patient_ref}>
                        <button type="button" onClick={() => choose(p.patient_ref)} aria-current={selected === p.patient_ref}
                          className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors ${selected === p.patient_ref ? 'bg-teal-wash' : 'hover:bg-sunken'}`}>
                          <span>
                            <span className="tabular block font-medium">{p.patient_ref}</span>
                            <span className="t-small">Hospital {p.hospital}, {p.hours} h stay</span>
                          </span>
                          <Pill tone={p.dataset_label_positive ? 'outcome' : 'neutral'}>
                            label {p.dataset_label_positive ? 'positive' : 'negative'}
                          </Pill>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
          <p className="t-small border-t border-line px-5 py-3"><Icon name="info" className="mr-1 inline h-4 w-4" />{hosted?'This service offers generated cases only.':'Historical replay stays on this computer.'}</p>
        </div>
      </dialog>
    </>
  )
}
