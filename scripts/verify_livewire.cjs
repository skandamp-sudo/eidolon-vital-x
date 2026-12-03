const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const fs = require('fs'),
  path = require('path'),
  assert = require('node:assert/strict')
const root =
  process.env.LIVEWIRE_KIT ||
  path.join(require('node:os').homedir(), 'Desktop', 'VITAL-X-LIVEWIRE-DEMO')
const out =
  process.env.LIVEWIRE_SCREENSHOTS ||
  fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'livewire-synthetic-'))
const base = 'http://127.0.0.1:4174'
;(async () => {
  fs.mkdirSync(out, { recursive: true })
  const b = await chromium.launch({ channel: 'chrome' })
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 980 }, reducedMotion: 'reduce' })
    p.setDefaultTimeout(20000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const btn = (n) => p.getByRole('button', { name: n, exact: true }),
      nav = (n) =>
        p
          .getByRole('navigation', { name: 'Workspaces' })
          .getByRole('link', { name: n, exact: true })
          .click()
    const hist = fs
        .readdirSync(root)
        .filter((n) => n.endsWith('.psv'))
        .sort()[0],
      file = fs.readFileSync(path.join(root, hist), 'utf8'),
      ref = hist.split('.')[0],
      model = 'hgb-fa94417d2666aacf'
    await p.goto(base + '/#/studio')
    await p.getByText('96 approved calibration stays', { exact: true }).waitFor()
    await p.getByLabel('Search reference').fill(ref)
    await p.getByText('1 matches', { exact: true }).waitFor()
    await p.locator('.studio-cases button').click()
    await p.getByRole('heading', { name: 'Validated preview' }).waitFor()
    await btn('Import').click()
    await p.locator('.studio-drop').evaluate(
      (el, { file, hist }) => {
        const dt = new DataTransfer()
        dt.items.add(new File([file], hist, { type: 'text/plain' }))
        el.dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer: dt }))
      },
      { file, hist },
    )
    await p.getByRole('heading', { name: 'Validated preview' }).waitFor()
    assert.equal(
      await p.locator('.studio-scroll tbody tr').count(),
      file.trim().split('\n').length - 1,
    )
    const res = p.waitForResponse((r) => r.url().endsWith('/api/studio/process'))
    await btn('Run frozen model').click()
    const processed = await (await res).json()
    assert(processed.patient_ref.startsWith('LW-H-'))
    await p.getByRole('heading', { name: 'Calibrated prediction' }).waitFor()
    const query = (id) =>
      '/api/monitor/timeline?' + new URLSearchParams({ model_id: model, patient_ref: id })
    const original = await (await p.request.get('http://127.0.0.1:8000' + query(ref))).json()
    const imported = await (await p.request.get(base + query(processed.patient_ref))).json()
    assert.deepEqual(imported.risk, original.risk)
    assert.equal(processed.risk, original.risk.at(-1))
    console.log(
      'A–D: historical drag/drop, validated preview, calibrated score and full trajectory parity passed',
    )
    await btn('Open Monitor').click()
    await p.locator('#atlas-vital').selectOption('Temp')
    await p.getByRole('slider', { name: 'Atlas patient hour' }).fill('12')
    await nav('Guard')
    await p.locator('.syn-inspector').waitFor()
    await nav('Lab')
    await p.locator('.vx-universe-detail').waitFor()
    await btn('Fault designer').click()
    const pr = p.waitForResponse(
      (r) =>
        r.url().includes('/api/lab/perturb') &&
        r.request().postData()?.includes(processed.patient_ref),
    )
    await btn('Simulate this fault').click()
    const single = await (await pr).json()
    assert.equal(single.patient_ref, processed.patient_ref)
    assert(Array.isArray(single.perturbed_risk))
    const sw = p.waitForResponse(
      (r) =>
        r.url().includes('/api/lab/stability') &&
        JSON.parse(r.request().postData() || '{}').scenarios?.length === 36,
    )
    await btn('Run all 36 faults').click()
    const panel = await (await sw).json()
    assert.equal(Object.keys(panel.scenario_risks).length, 36)
    await btn('Risk universe').click()
    await p.locator('.vx-universe-detail').waitFor()
    await btn('Pin scenario').click()
    await p.locator('.syn-columns article').first().waitFor()
    await p.getByRole('slider', { name: 'Landscape hour' }).press('ArrowRight')
    await p.locator('.vx-universe-detail').waitFor()
    console.log(
      'E–G: shared Monitor, Guard, single fault, 36 scenarios, spatial pin and time navigation passed',
    )
    await nav('Data Studio')
    await btn('Editor').click()
    await p.getByLabel('HR hour 1', { exact: true }).fill('82')
    await btn('Add hour').click()
    await p.getByLabel('HR hour 2', { exact: true }).fill('95')
    await p.getByLabel('Temp hour 2', { exact: true }).fill('37.6')
    await btn('Laboratory').click()
    await p.getByLabel('Lactate hour 2', { exact: true }).fill('1.8')
    await btn('Context').click()
    await p.getByLabel('Age hour 1', { exact: true }).fill('65')
    await btn('Vitals').click()
    await p.getByLabel('HR hour 1', { exact: true }).focus()
    await btn('Mark cell missing').click()
    assert.equal(await p.getByLabel('HR hour 1', { exact: true }).inputValue(), '')
    await p.getByLabel('HR hour 1', { exact: true }).fill('82')
    await btn('Validate history').click()
    await p.getByRole('heading', { name: 'Validated preview' }).waitFor()
    const manual = p.waitForResponse((r) => r.url().endsWith('/api/studio/process'))
    await btn('Run frozen model').click()
    const m = await (await manual).json()
    assert(m.patient_ref.startsWith('LW-S-'))
    assert(Number.isFinite(m.risk))
    await p.getByRole('heading', { name: 'Calibrated prediction' }).waitFor()
    await p.evaluate(() => window.scrollTo(0, 0))
    await p.screenshot({ path: out + '/synthetic-editor.jpg', type: 'jpeg', quality: 77 })
    await btn('Open Overview').click()
    await p.getByText('Prediction returned', { exact: true }).waitFor()
    await nav('Data Studio')
    await btn('Import').click()
    const pick = p.getByLabel('Observation file')
    await pick.setInputFiles(path.join(root, 'synthetic-deterioration.csv'))
    await btn('Run frozen model').click()
    await p.getByText('3.707%', { exact: true }).waitFor()
    await btn('Switch to dark theme').click()
    await p
      .locator('.studio-result')
      .screenshot({ path: out + '/synthetic-prediction.jpg', type: 'jpeg', quality: 80 })
    const download = p.waitForEvent('download')
    await btn('Download blank CSV').click()
    assert((await download).suggestedFilename().endsWith('.csv'))
    for (const [name, body, msg] of [
      ['bad.csv', 'name,email\nhello,world', 'Unrecognized header'],
      ['large.psv', 'x'.repeat(50000), 'exceeds 48 KiB'],
      ['altered.psv', file.replace(/\n[^|]+\|/, '\n333|'), 'outside the approved'],
    ]) {
      await pick.setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(body) })
      await p.getByRole('alert').filter({ hasText: msg }).waitFor()
      assert.equal(await p.getByRole('heading', { name: 'Calibrated prediction' }).count(), 0)
    }
    await pick.setInputFiles({
      name: 'approved.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(file.replaceAll('|', ',')),
    })
    await p.getByRole('heading', { name: 'Validated preview' }).waitFor()
    await btn('Full screen').click()
    await btn('Exit full screen').click()
    assert.deepEqual(errors, [])
    console.log(
      'H–I: manual editor, signal chart, synthetic CSV, exact signature, CSV variant, missing values, template, fullscreen, dark theme and invalid file rejection passed',
    )
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
