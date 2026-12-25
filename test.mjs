import { makeServer } from './server.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
test('server serves the application and rejects private paths', async (t) => {
  const server = makeServer()
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  for (const f of ['/', '/app.js', '/ui.js', '/base.css', '/icons.svg']) {
    const r = await fetch(url + f)
    assert.equal(r.status, 200, f)
    assert.ok((await r.text()).length > 80)
  }
  assert.equal((await fetch(url + '/server.mjs')).status, 404)
  assert.equal((await fetch(url + '/.data/store.db')).status, 404)
  assert.equal(
    (await fetch(url + '/', { headers: { Origin: 'https://example.org' } }))
      .status,
    403,
  )
})

import { review } from './web/review.js'
test('recognises CSP framing and MIME', () => {
  const r = review(
    "CONTENT-security-policy: default-src 'self'; frame-ancestors 'none'\r\nx-content-type-options: nosniff",
  )
  assert.equal(r.filter((x) => x.status === 'Baseline met').length, 3)
})
test('does not preserve input secrets', () => {
  assert.ok(
    !JSON.stringify(review('set-cookie: secret-123')).includes('secret-123'),
  )
  assert.throws(() => review('empty'))
})
test('disabled HSTS or broad script source needs review', () => {
  const r = review(
    "strict-transport-security: max-age=0\nContent-Security-Policy: default-src 'self'; script-src *",
  )
  assert.equal(r[0].status, 'Review')
  assert.equal(r[1].status, 'Review')
})

import { actions, compare, snapshot } from './web/compare.js'
import { checks } from './web/review.js'
test('compare separates manual scope changes from outcomes', () => {
  const m = checks.map(([title]) => ({ title, status: 'Confirmed' }))
  const old = snapshot(review('x-content-type-options: nosniff'), m)
  m[0].status = 'Not applicable'
  const latest = snapshot(review('Content-Type: text/html'), m)
  assert.deepEqual(
    compare(old, latest).map((x) => x.change),
    ['Recheck', 'Scope changed'],
  )
  assert.equal(actions(latest).length, 5)
})
test('snapshots discard raw values and reject invalid fields', () => {
  const m = checks.map(([title]) => ({ title, status: 'Not reviewed' }))
  const h = review('x-test: text')
  h[0].secret = 'private'
  assert.ok(!JSON.stringify(snapshot(h, m)).includes('private'))
  assert.throws(() => snapshot([], m))
  h[0].status = 'anything'
  assert.throws(() => snapshot(h, m))
})

import { readFileSync as readTheme } from 'node:fs'
test('version 3 theme controls and assets are included', () => {
  assert.match(readTheme('web/index.html', 'utf8'), /id="appearance"/)
  for (const name of ['sun', 'moon'])
    assert.ok(readTheme('web/icons.svg', 'utf8').includes('id="' + name + '"'))
  assert.match(readTheme('web/theme.css', 'utf8'), /html.night/)
})

import { makePlan, shown, planCSV } from './web/plans.js'
test('plans exclude raw values', () => {
  const p = makePlan(
    'Demo',
    [{ label: 'A', status: 'Review', value: 'SECRET' }],
    new Map([['A', { owner: 'QA' }]]),
  )
  assert.equal(p.tasks[0].owner, 'QA')
  assert.ok(!JSON.stringify(p).includes('SECRET'))
  assert.equal(planCSV(p).length, 2)
})
test('overdue excludes completed and undated checks', () => {
  const tasks = [
    { stage: 'Done', due: '2026-01-01' },
    { stage: 'To do', due: '2026-02-01' },
    { stage: 'To do', due: '' },
  ]
  assert.equal(shown(tasks, 'Overdue', '2026-03-01').length, 1)
})
test('priority sorting keeps source intact', () => {
  const tasks = [{ priority: 'Low' }, { priority: 'High' }]
  assert.equal(shown(tasks, 'All', '')[0].priority, 'High')
  assert.equal(tasks[0].priority, 'Low')
})
