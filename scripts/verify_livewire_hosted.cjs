const fs = require('fs'),
  path = require('path'),
  http = require('http'),
  assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const dist = path.resolve(__dirname, '../frontend/dist')
;(async () => {
  const server = http.createServer((req, res) => {
    const file = path.resolve(dist, '.' + (req.url === '/' ? '/index.html' : req.url))
    if (!file.startsWith(dist + '/') || !fs.existsSync(file)) {
      res.writeHead(404)
      return res.end()
    }
    res.setHeader(
      'content-type',
      file.endsWith('.js')
        ? 'application/javascript'
        : file.endsWith('.html')
          ? 'text/html'
          : file.endsWith('.css')
            ? 'text/css'
            : 'application/octet-stream',
    )
    fs.createReadStream(file).pipe(res)
  })
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
  let b
  try {
    b = await chromium.launch({ channel: 'chrome' })
    const p = await b.newPage()
    const local = []
    p.on('request', (r) => {
      if (r.url().includes('/api/studio')) local.push(r.url())
    })
    // Feed only signed-in health to the production shell; no patient data or inference fixtures.
    await p.route('**/api/relay?**', (r) =>
      r.fulfill({
        status: r.request().url().endsWith('route=health') ? 200 : 503,
        json: r.request().url().endsWith('route=health')
          ? { status: 'ok' }
          : { detail: 'Unavailable' },
      }),
    )
    await p.goto('http://127.0.0.1:' + server.address().port + '/#/studio')
    await p.getByLabel('Judge pass').fill('x'.repeat(43))
    await p.getByRole('button', { name: 'Open live console' }).click()
    await p.getByText('Available on the local console', { exact: true }).waitFor()
    assert.equal(await p.locator('input[type=file]').count(), 0)
    assert.equal(await p.getByRole('button', { name: 'Editor', exact: true }).count(), 0)
    assert.deepEqual(local, [])
    console.log(
      'J: standard production browser bundle renders local-only notice, no import/editor controls and no studio requests.',
    )
  } finally {
    await b?.close()
    server.closeAllConnections()
    server.close()
  }
})().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
