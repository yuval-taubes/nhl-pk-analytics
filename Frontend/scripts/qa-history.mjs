import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { buildDataset, seasons, seasonLabel } from '../src/lab/data.ts'
import { history } from '../src/lab/history.ts'

const read = async (file) => JSON.parse(await readFile('public/data/' + file + '.json', 'utf8'))
const raw = await read('games')
const h = history(raw)
assert.equal(new Set(raw.map((r) => r[0] + '-' + r[1])).size, raw.length)
assert.deepEqual(
  raw.filter((r) => !r[9]).map((r) => [r[0], r[1]]),
  [[2021, 21028]]
)
let shots = 0
for (const y of seasons) {
  const games = raw.filter((g) => g[0] === y)
  if (y < 2026) assert.equal(games.length, 1312)
  const d = buildDataset(await read('plays-' + y))
  const byId = new Map(games.map((row) => [row[1], row]))
  assert.equal(d.teams.length, 32)
  assert.equal(d.year, y)
  shots += d.league.plays.length
  for (const p of d.league.plays) {
    const r = byId.get(p.game)
    assert.equal(r[9], 1)
    assert.equal(r[p.home ? 3 : 4], p.PP)
    assert.equal(r[p.home ? 4 : 3], p.PK)
  }
  if (y > 2021) {
    const stats = h.results.get(y)
    assert.equal(
      stats.n,
      games.reduce((n, g) => n + g[5] + g[7], 0)
    )
    assert.equal(
      stats.goals,
      games.reduce((n, g) => n + g[6] + g[8], 0)
    )
    assert.equal(
      stats.bins.reduce((n, b) => n + b.n, 0),
      stats.n
    )
    assert.ok(stats.model > 0 && stats.model < 1)
  }
}
const match = (db, date) =>
  db.replay.get(2025).find((r) => r.game.pp === 'WPG' && r.game.pk === 'VGK' && r.game.date === date)
const date = '2026-04-13'
const prediction = match(h, date).prediction
assert.equal(prediction.p.toFixed(4), '0.2087')
const changed = structuredClone(raw)
for (const g of changed)
  if (g[2] >= date) {
    g[6] = g[5]
    g[8] = g[7]
  }
assert.deepEqual(match(history(changed), date).prediction, prediction)
assert.deepEqual(history(raw.filter((r) => r[2] < date)).forecast(2025, 'WPG', 'VGK'), prediction)
console.log(shots, 'shots checked against', raw.length, 'games. Same-day and future outcomes excluded.')
const browser = await chromium.launch({ channel: process.env.QA_BROWSER_CHANNEL ?? 'msedge' })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
  const url = process.argv[2]
    ? pathToFileURL(process.argv[2]).href
    : process.env.QA_BASE_URL ?? 'http://127.0.0.1:5173/'
  const errors = []
  if (url.startsWith('file:')) {
    page.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push(req.url())
    })
    await page.context().setOffline(true)
  }
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(15000)
  const el = (s) => page.locator(s)
  const field = (name) => page.getByLabel(name, { exact: true })
  const button = (name) => page.getByRole('button', { name, exact: true }).click()
  const go = (name) => page.getByRole('link', { name, exact: true }).click()
  const season = async (y) => {
    await field('Season').selectOption(String(y))
    await el('.ice-sub')
      .filter({ hasText: seasonLabel(y) })
      .waitFor()
  }
  const fits = async () => {
    for (const width of [1280, 1172, 980, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 800 })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    }
  }
  await page.goto(url + '#/trends')
  await el('.trend-chart').waitFor()
  assert.equal(await el('.spark button').count(), 73)
  await fits()
  await button('Explore all 45 shots')
  assert.equal(await el('.play-list h2').textContent(), '45 plays')
  await button('Show full season')
  assert.equal(await el('.play-list h2').textContent(), '435 plays')
  await go('Trends')
  await button('5 games')
  await button('Play trend')
  await page.waitForFunction(() => +document.querySelector('[aria-label="Through game"]').value >= 6)
  await button('Pause trend')
  await button('20 games')
  await field('Compare period').selectOption('prior')
  assert.equal(await el('.spark button').count(), 63)
  await button('By date')
  await field('Split date').fill('2026-01-01')
  assert.match(await el('.trend-line').innerText(), /2026-01-01/)
  await button('Penalty kill')
  await field('Team').selectOption('EDM')
  for (const year of seasons) {
    await season(year)
    assert.equal(await field('Team').inputValue(), 'EDM')
    assert.equal(
      await page.getByRole('button', { name: 'Penalty kill' }).getAttribute('aria-pressed'),
      'true'
    )
    assert.equal(await field('Team').locator('option').count(), 32)
  }
  await season(2026)
  await go('Play explorer')
  assert.match(await el('.play-links a').last().getAttribute('href'), /20262027/)
  assert.equal(await el('option[value="video"]').count(), 1)
  const video = JSON.parse(await readFile('src/lab/highlights-2026.json', 'utf8'))
  const goals = new Set(
    (await read('plays-2026')).rows.filter((r) => r[6] === 'GOAL').map((r) => String(r[0]))
  )
  for (const [id, slug] of Object.entries(video)) {
    assert.ok(goals.has(id))
    assert.match(slug, /^[a-zA-Z0-9-]+$/)
  }
  await season(2023)
  assert.equal(await el('option[value="video"]').count(), 0)
  assert.match(await el('.play-links a').last().getAttribute('href'), /20232024/)
  await go('Matchup')
  await season(2025)
  await field('PP team').selectOption('WPG')
  await field('PK team').selectOption('VGK')
  await button('Forecast & results')
  await field('Forecast date').selectOption(date)
  assert.match(await el('.forecast h2').innerText(), /20.9%/)
  assert.match(await el('.forecast-facts').innerText(), /1 goal.*5/)
  await el('.model-review summary').click()
  await fits()
  assert.deepEqual(errors, [])
  console.log('Season selection, trends, playback, filters, forecast replay and responsive views passed.')
} finally {
  await browser.close()
}
