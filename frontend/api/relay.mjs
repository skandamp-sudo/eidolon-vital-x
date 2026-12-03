// The browser supplies only its judge pass. Service credentials stay on the server.
import { createHash } from 'node:crypto'

const routes = new Map([
  ['health', 'GET'], ['core/model', 'GET'], ['monitor/patients', 'GET'],
  ['monitor/timeline', 'GET'], ['guard/config', 'GET'], ['dataset/summary', 'GET'],
  ['evidence/summary', 'GET'], ['lab/scenarios', 'GET'],
  ['lab/perturb', 'POST'], ['lab/stability', 'POST'],
])
const reply = (status, detail) => Response.json({detail}, {status, headers:{'cache-control':'no-store'}})

async function readBody(stream) {
  if (!stream) return null
  const reader = stream.getReader()
  const chunks = []
  let size = 0
  try {
    for (;;) {
      const {value, done} = await reader.read()
      if (done) return Buffer.concat(chunks, size)
      size += value.length
      if (size > 65536) throw new RangeError()
      chunks.push(value)
    }
  } finally {
    await reader.cancel().catch(() => {})
  }
}

export default {
  async fetch(request) {
    const origin = process.env.VITALX_RAILWAY_ORIGIN || ''
    const secret = process.env.VITALX_RELAY_SECRET || ''
    const judges = (process.env.VITALX_JUDGE_SHA256 || '').split(',')
    if (!/^https:\/\/[a-z0-9-]+\.up\.railway\.app$/.test(origin) ||
        !/^[A-Za-z0-9_-]{43,128}$/.test(secret) || judges.length > 16 ||
        !judges.every(d => /^[a-f0-9]{64}$/.test(d))) return reply(503,'Demo unavailable')
    const authorization = request.headers.get('authorization') || ''
    const credential = /^Bearer ([A-Za-z0-9_-]{43,128})$/.exec(authorization)
    if (!credential || !judges.includes(createHash('sha256').update(credential[1]).digest('hex')))
      return reply(401,'Judge access required')
    if (request.url.length > 2048) return reply(400,'Invalid request')
    const params = new URL(request.url).searchParams
    const route = params.get('route')
    if (params.getAll('route').length !== 1 || !routes.has(route)) return reply(404,'Unknown route')
    if (routes.get(route) !== request.method) return reply(405,'Method unavailable')
    params.delete('route')
    const allowed = route === 'monitor/timeline' ? ['patient_ref','model_id'] : route === 'lab/scenarios' ? ['hour'] : []
    for (const key of params.keys())
      if (!allowed.includes(key) || params.getAll(key).length !== 1) return reply(400,'Invalid query')
    const post = request.method === 'POST'
    if (post && request.headers.get('content-type')?.split(';')[0] !== 'application/json')
      return reply(415,'JSON required')
    const length = request.headers.get('content-length')
    if (length !== null && (!/^\d{1,6}$/.test(length) || Number(length) > 65536))
      return reply(413,'Request too large')
    try {
      const signal = AbortSignal.timeout(20000)
      const body = post ? await readBody(request.body?.pipeThrough(new TransformStream(), {signal})) : undefined
      const response = await fetch(origin+'/api/'+route+'?'+params, {
        method:request.method, body, signal, redirect:'error', cache:'no-store',
        headers:{authorization, 'x-vitalx-relay':secret, 'content-type':'application/json'},
      })
      if (!response.headers.get('content-type')?.startsWith('application/json'))
        return reply(502,'Demo unavailable')
      return new Response(await response.arrayBuffer(), {status:response.status,
        headers:{'cache-control':'private, no-store', 'content-type':'application/json','x-content-type-options':'nosniff'}})
    } catch (error) {
      if (error instanceof RangeError) return reply(413,'Request too large')
      return reply(503,'Demo temporarily unavailable')
    }
  },
}
