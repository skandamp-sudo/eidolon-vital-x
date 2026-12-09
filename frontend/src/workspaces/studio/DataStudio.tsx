import { useEffect, useRef, useState } from 'react'
import { hosted } from '../../api/judgeAccess'
import { TimeChart } from '../../charts/TimeChart'
import { useApp } from '../../state/context'
import { Button, Icon } from '../../components/ui/kit'
import {
  readFile,
  studioRequest,
  syntheticCSV,
  type Draft,
  type Preview,
  type Result,
  type Schema,
  type Stay,
} from './input'
import './studio.css'

export default function DataStudio() {
  return hosted ? (
    <section className="surface p-6">
      <h2 className="t-heading">Available on the local console</h2>
      <p>
        Historical files, the calibration library and the observation editor stay on the operator’s
        computer. The hosted console offers the two built-in synthetic cases.
      </p>
    </section>
  ) : (
    <LocalStudio />
  )
}

const message = (e: unknown) => (e instanceof Error ? e.message : 'Request unavailable.')
const blank = (n: number, hour: number) =>
  Array.from({ length: n }, (_, i) => (i === n - 1 ? String(hour) : ''))
function LocalStudio() {
  const { go, select } = useApp()
  const [schema, setSchema] = useState<Schema | null>(null),
    [catalog, setCatalog] = useState<Stay[]>([])
  const [libraryStatus, setLibraryStatus] = useState('Checking calibration manifests…')
  const [tab, setTab] = useState('Library'),
    [query, setQuery] = useState(''),
    [min, setMin] = useState('1')
  const [channel, setChannel] = useState(''),
    [event, setEvent] = useState(''),
    [page, setPage] = useState(0)
  const [rows, setRows] = useState<string[][]>([]),
    [group, setGroup] = useState('Vitals')
  const [focused, setFocused] = useState<{ hour: number; field: number } | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null),
    [preview, setPreview] = useState<Preview | null>(null)
  const [result, setResult] = useState<Result | null>(null),
    [signal, setSignal] = useState('HR')
  const [busy, setBusy] = useState(''),
    [error, setError] = useState(''),
    [drag, setDrag] = useState(false)
  const [full, setFull] = useState(false),
    [retry, setRetry] = useState(0)
  const box = useRef<HTMLDivElement>(null),
    input = useRef<HTMLInputElement>(null),
    epoch = useRef(0)
  useEffect(() => {
    const control = new AbortController()
    const generation = epoch
    studioRequest<Schema>('schema', undefined, control.signal)
      .then((s) => {
        setSchema(s)
        setRows((old) => (old.length ? old : [blank(Object.keys(s.fields).length, 1)]))
      })
      .catch((e) => {
        if (!control.signal.aborted) setError(message(e))
      })
    studioRequest<Stay[]>('library', undefined, control.signal)
      .then((data) => {
        setCatalog(data)
        setLibraryStatus(data.length ? data.length + ' approved calibration stays' : 'No local calibration library is configured. Choose Editor to construct a synthetic history.')
      })
      .catch((e) => {
        if (!control.signal.aborted) setLibraryStatus(message(e))
      })
    const onFull = () => setFull(document.fullscreenElement === box.current)
    document.addEventListener('fullscreenchange', onFull)
    return () => {
      control.abort()
      generation.current++
      document.removeEventListener('fullscreenchange', onFull)
    }
  }, [retry])
  function reset() {
    epoch.current++
    setDraft(null)
    setPreview(null)
    setResult(null)
    setError('')
    setBusy('')
  }
  async function validate(source: Draft | File) {
    if (!schema) return
    reset()
    const version = epoch.current
    try {
      setBusy(source instanceof File ? 'Reading and checking file…' : 'Checking history…')
      const payload = source instanceof File ? await readFile(source, schema) : source
      if (version !== epoch.current) return
      setBusy('Validating source and observation schema…')
      const data = await studioRequest<Preview>('preview', payload)
      if (version !== epoch.current) return
      setDraft(payload)
      setPreview(data)
    } catch (e) {
      if (version === epoch.current) setError(message(e))
    } finally {
      if (version === epoch.current) setBusy('')
    }
  }
  async function process() {
    if (!draft) return
    const version = epoch.current
    setBusy('Scoring the verified history…')
    setError('')
    setResult(null)
    try {
      const data = await studioRequest<Result>('process', draft)
      if (version === epoch.current) {
        setResult(data)
        select(data.patient_ref)
      }
    } catch (e) {
      if (version === epoch.current) setError(message(e))
    } finally {
      if (version === epoch.current) setBusy('')
    }
  }
  const fields = Object.keys(schema?.fields ?? {}),
    fieldIndex = fields.indexOf(signal)
  const filtered = catalog.filter(
    (c) =>
      c.reference.toLowerCase().includes(query.toLowerCase()) &&
      c.hours >= Number(min) &&
      (!channel || c.available[channel] > 0) &&
      (!event || c.events.includes(event)),
  )
  const groups = {
    Vitals: fields.slice(0, 8),
    Laboratory: fields.slice(8, 34),
    Context: fields.slice(34),
  }
  const edit = (fn: (old: string[][]) => string[][]) => {
    reset()
    setRows(fn)
  }
  const data =
    preview?.rows ??
    (tab === 'Editor'
      ? rows.map((row) =>
          row.map((v) => (v !== '' && Number.isFinite(Number(v)) ? Number(v) : null)),
        )
      : [])
  function category(name: string) {
    const i = fields.indexOf(name)
    return i < 8 ? 'vital' : i < 34 ? 'lab' : 'context'
  }
  const options = (items: string[]) => items.map((n) => <option key={n}>{n}</option>)
  function download() {
    if (!schema) return
    const url = URL.createObjectURL(
      new Blob([syntheticCSV(schema, [blank(fields.length, 1)])], { type: 'text/csv' }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'livewire-synthetic-template.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <div ref={box} className="studio">
      <div className="studio-bar">
        <div className="studio-tabs" role="group" aria-label="History source">
          {['Library', 'Import', 'Editor'].map((t) => (
            <Button
              key={t}
              pressed={t === tab}
              onClick={() => {
                reset()
                setTab(t)
              }}
            >
              {t}
            </Button>
          ))}
        </div>
        {document.fullscreenEnabled && (
          <Button
            onClick={() => {
              const op = full ? document.exitFullscreen() : box.current?.requestFullscreen()
              op?.catch(() => setError('Full screen unavailable.'))
            }}
          >
            {full ? 'Exit full screen' : 'Full screen'}
          </Button>
        )}
      </div>
      {!schema && (
        <section className="surface p-5">
          <p role="status">{error || 'Loading local data schema…'}</p>
          <Button
            onClick={() => {
              reset()
              setRetry((n) => n + 1)
            }}
          >
            Retry connection
          </Button>
        </section>
      )}
      {schema && tab === 'Library' && (
        <section className="studio-panel">
          <h2>Calibration library</h2>
          <p>{libraryStatus}</p>
          <div className="studio-fields">
            <label>
              Search reference
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setPage(0)
                }}
                placeholder="Hospital or study reference"
              />
            </label>
            <label>
              Minimum recorded hours
              <input
                type="number"
                min="1"
                max="96"
                value={min}
                onChange={(e) => {
                  setMin(e.target.value)
                  setPage(0)
                }}
              />
            </label>
            <label>
              Recorded measurement
              <select
                value={channel}
                onChange={(e) => {
                  setChannel(e.target.value)
                  setPage(0)
                }}
              >
                <option value="">Any channel</option>
                {options(schema.channels)}
              </select>
            </label>
            <label>
              Integrity event
              <select
                value={event}
                onChange={(e) => {
                  setEvent(e.target.value)
                  setPage(0)
                }}
              >
                <option value="">Any event</option>
                {options([...new Set(catalog.flatMap((c) => c.events))].sort())}
              </select>
            </label>
          </div>
          <div className="studio-cases">
            {filtered.slice(page * 6, page * 6 + 6).map((c) => (
              <button key={c.key} onClick={() => validate({ key: c.key })}>
                <strong>{c.reference}</strong>
                <span>{c.hours} recorded hours</span>
                <small>{c.events.join(' · ') || 'No detected events'}</small>
              </button>
            ))}
          </div>
          <div className="studio-actions">
            <span>{filtered.length} matches</span>
            <Button disabled={!page} onClick={() => setPage((n) => n - 1)}>
              Previous
            </Button>
            <Button
              disabled={(page + 1) * 6 >= filtered.length}
              onClick={() => setPage((n) => n + 1)}
            >
              Next
            </Button>
          </div>
          {!catalog.length && (
            <Button onClick={() => setRetry((n) => n + 1)}>Reload library</Button>
          )}
        </section>
      )}
      {schema && tab === 'Import' && (
        <section className="studio-panel">
          <h2>Import observations</h2>
          <div
            className={'studio-drop ' + (drag ? 'drag' : '')}
            onDragOver={(e) => {
              e.preventDefault()
              setDrag(true)
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDrag(false)
              if (e.dataTransfer.files.length === 1) void validate(e.dataTransfer.files[0])
              else {
                reset()
                setError('Choose one file at a time.')
              }
            }}
          >
            <Icon name="studio" className="mx-auto mb-3 h-8 w-8 text-teal-ink" />
            <strong>Drop a PSV or CSV history here</strong>
            <p>
              Approved PhysioNet calibration histories or explicitly synthetic CSV templates. Up to
              48 KiB and 96 hours.
            </p>
            <input
              ref={input}
              type="file"
              aria-label="Observation file"
              accept=".psv,.csv"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void validate(f)
                e.target.value = ''
              }}
            />
            <Button onClick={() => input.current?.click()}>Choose file</Button>
          </div>
          <p>
            Historical contents are matched locally. Only their fingerprint is sent to the local
            API.
          </p>
          <Button onClick={download}>Download blank CSV</Button>
        </section>
      )}
      {schema && tab === 'Editor' && (
        <section className="studio-panel">
          <h2>Synthetic observation editor</h2>
          <p>
            Enter invented observations in the displayed units. Leave cells empty for missing
            measurements. Removing a row renumbers subsequent synthetic hours.
          </p>
          <div className="studio-actions">
            {Object.keys(groups).map((g) => (
              <Button
                key={g}
                pressed={group === g}
                onClick={() => {
                  setGroup(g)
                  setFocused(null)
                }}
              >
                {g}
              </Button>
            ))}
            <Button onClick={download}>Download blank CSV</Button>
          </div>
          <div className="studio-scroll">
            <table>
              <thead>
                <tr>
                  <th>Hour</th>
                  {groups[group as keyof typeof groups]
                    .filter((n) => n !== 'ICULOS')
                    .map((n) => (
                      <th key={n} data-field={category(n)}>
                        {n}
                        <small>{schema.fields[n]}</small>
                      </th>
                    ))}
                  <th>Hours</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <th>{i + 1}</th>
                    {groups[group as keyof typeof groups]
                      .filter((n) => n !== 'ICULOS')
                      .map((n) => {
                        const j = fields.indexOf(n)
                        return (
                          <td key={n}>
                            <input
                              aria-label={n + ' hour ' + (i + 1)}
                              onFocus={() => setFocused({ hour: i, field: j })}
                              type="number"
                              step="any"
                              placeholder="—"
                              value={r[j]}
                              onChange={(e) => {
                                const val = e.target.value
                                edit((old) =>
                                  old.map((row, k) =>
                                    k === i ? row.map((cell, c) => (c === j ? val : cell)) : row,
                                  ),
                                )
                              }}
                            />
                          </td>
                        )
                      })}
                    <td>
                      <Button
                        disabled={rows.length === 1}
                        onClick={() => {
                          setFocused(null)
                          edit((old) =>
                            old
                              .filter((_, k) => k !== i)
                              .map((row, k) => [...row.slice(0, -1), String(k + 1)]),
                          )
                        }}
                      >
                        Remove
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="studio-actions">
            <Button
              disabled={rows.length >= schema.max_hours}
              onClick={() => edit((old) => [...old, blank(fields.length, old.length + 1)])}
            >
              Add hour
            </Button>
            <Button
              disabled={!focused || !rows[focused.hour]?.[focused.field]}
              onClick={() => {
                if (focused)
                  edit((old) =>
                    old.map((r, i) =>
                      i === focused.hour ? r.map((v, j) => (j === focused.field ? '' : v)) : r,
                    ),
                  )
              }}
            >
              Mark cell missing
            </Button>
            <Button onClick={() => validate({ synthetic_csv: syntheticCSV(schema, rows) })}>
              Validate history
            </Button>
          </div>
        </section>
      )}
      {busy && (
        <p role="status" className="studio-status">
          {busy}
        </p>
      )}
      {error && (
        <p role="alert" className="studio-error">
          {error}
        </p>
      )}
      {preview && (
        <section className="studio-panel">
          <h2>Validated preview</h2>
          <p>
            {preview.title} · {preview.hours} recorded hours · 40 input fields
          </p>
          <div className="studio-scroll">
            <table>
              <thead>
                <tr>
                  {['ICULOS', ...fields.filter((n) => n !== 'ICULOS')].map((n) => (
                    <th key={n} data-field={category(n)}>
                      {n}
                      <small>{schema?.fields[n]}</small>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((r) => (
                  <tr key={r.at(-1)}>
                    {[r.at(-1), ...r.slice(0, -1)].map((v, i) => (
                      <td key={i}>{v ?? '—'}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button disabled={!!busy} variant="primary" onClick={process}>
            Run frozen model
          </Button>
        </section>
      )}
      {schema && data.length > 0 && (
        <section className="studio-panel">
          <label>
            Inspect signal{' '}
            <select value={signal} onChange={(e) => setSignal(e.target.value)}>
              {options(fields.filter((n) => n !== 'ICULOS'))}
            </select>
          </label>
          <TimeChart
            title={signal + ' · ' + schema.fields[signal]}
            hours={data.map((r) => Number(r.at(-1)))}
            lines={[
              {
                key: signal,
                label: signal,
                color: 'var(--teal)',
                values: data.map((r) => r[fieldIndex]),
              },
            ]}
            height={185}
          />
        </section>
      )}
      {result && (
        <section className="studio-result" aria-live="polite">
          <h2>Calibrated prediction</h2>
          <strong>{(result.risk * 100).toFixed(3)}%</strong>
          <p>
            {result.title} · Hour {result.hour} · Threshold {(100 * result.threshold).toFixed(3)}% ·{' '}
            {result.model_id}
          </p>
          <div className="studio-actions">
            {(['overview', 'monitor', 'guard', 'lab'] as const).map((r) => (
              <Button key={r} onClick={() => go(r)}>
                Open {r[0].toUpperCase() + r.slice(1)}
              </Button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
