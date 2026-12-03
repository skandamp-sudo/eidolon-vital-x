export type Schema = {
  fields: Record<string, string>
  synthetic_header: string[]
  channels: string[]
  max_hours: number
  max_bytes: number
}
export type Stay = {
  reference: string
  key: string
  hours: number
  available: Record<string, number>
  events: string[]
}
export type Draft = { key: string } | { synthetic_csv: string }
export type Preview = { title: string; hours: number; fields: string[]; rows: (number | null)[][] }
export type Result = {
  title: string
  hour: number
  risk: number
  threshold: number
  model_id: string
  patient_ref: string
}
const numeric = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d{1,3})?$/

export async function studioRequest<T>(
  route: string,
  body?: Draft,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch('/api/studio/' + route, {
    method: body ? 'POST' : 'GET',
    cache: 'no-store',
    signal,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw Error(
      typeof error?.detail === 'string'
        ? error.detail
        : 'Local Data Studio is unavailable (' + response.status + ').',
    )
  }
  return response.json()
}

export function syntheticCSV(schema: Schema, rows: string[][]): string {
  return (
    [schema.synthetic_header.join(','), ...rows.map((row) => ['1', ...row].join(','))].join('\n') +
    '\n'
  )
}

export async function readFile(file: File, schema: Schema): Promise<Draft> {
  if (!/\.(csv|psv)$/i.test(file.name)) throw Error('Choose a .psv or .csv file.')
  if (file.size > schema.max_bytes) throw Error('File exceeds 48 KiB.')
  const text = new TextDecoder('utf-8', { fatal: true })
    .decode(await file.arrayBuffer())
    .replace(/\r\n/g, '\n')
  const lines = text.replace(/\n$/, '').split('\n')
  if (lines.length < 2 || lines.length > schema.max_hours + 1)
    throw Error('Provide 1–96 observation hours.')
  const header = lines[0],
    synthetic = header === schema.synthetic_header.join(',')
  const sep = header.includes('|') ? '|' : ','
  if (!synthetic && header !== [...Object.keys(schema.fields), 'SepsisLabel'].join(sep))
    throw Error(
      'Unrecognized header or units. Use official PhysioNet columns or the synthetic template.',
    )
  const bytes = new ArrayBuffer((lines.length - 1) * 41 * 8),
    view = new DataView(bytes)
  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(sep)
    if (cells.length !== 41 || (synthetic && cells[0] !== '1'))
      throw Error('Invalid column count or synthetic marker.')
    for (let k = 0; k < cells.length; k++) {
      const s = cells[k],
        missing = s === '' || s === 'NaN'
      if (
        !missing &&
        (s.length > 24 ||
          !numeric.test(s) ||
          !Number.isFinite(Number(s)) ||
          Math.abs(Number(s)) > 1e9)
      )
        throw Error('Invalid numeric observation at file row ' + (i + 1) + '.')
      view.setFloat64(((i - 1) * 41 + k) * 8, missing ? NaN : Number(s), true)
    }
  }
  if (synthetic) return { synthetic_csv: text }
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return {
    key: Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join(''),
  }
}
