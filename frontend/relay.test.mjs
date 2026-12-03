import assert from 'node:assert/strict'
import {randomBytes,createHash} from 'node:crypto'
import {test} from 'node:test'
import relay from './api/relay.mjs'

test('relay authenticates, confines upstream requests and bounds request bodies',async () => {
  const token=randomBytes(32).toString('base64url')
  const secret=randomBytes(32).toString('base64url')
  process.env.VITALX_RAILWAY_ORIGIN='https://example.up.railway.app'
  process.env.VITALX_RELAY_SECRET=secret
  process.env.VITALX_JUDGE_SHA256=createHash('sha256').update(token).digest('hex')
  const send=(route,init={})=>relay.fetch(new Request('https://example.test/api/relay?route='+route,init))
  const headers={authorization:'Bearer '+token,'content-type':'application/json'}
  assert.equal((await send('core/model')).status,401)
  assert.equal((await send('forbidden',{headers})).status,404)
  assert.equal((await send('health&route=lab/stability',{headers})).status,404)
  assert.equal((await send('health',{headers,method:'POST'})).status,405)
  assert.equal((await send('lab/stability',{headers,method:'POST',body:'x'.repeat(65537)})).status,413)
  const original=globalThis.fetch
  try {
    globalThis.fetch=async (url,init)=>{
      assert.equal(url,'https://example.up.railway.app/api/lab/scenarios?hour=48')
      assert.equal(init.headers['x-vitalx-relay'],secret)
      assert.equal(init.headers.cookie,undefined)
      assert.equal(init.redirect,'error')
      return Response.json({hour:48})
    }
    const res=await send('lab/scenarios&hour=48',{headers:{...headers,cookie:'unrelated'}})
    assert.deepEqual(await res.json(),{hour:48})
    assert.match(res.headers.get('cache-control'),/no-store/)
  } finally {globalThis.fetch=original}
})
