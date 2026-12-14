import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { buildDataset } from '../src/lab/data.ts'

const read = async (p) => JSON.parse(await readFile(p, 'utf8'))
const raw = await read('public/data/plays-2025.json')
const clips = await read('src/lab/highlights.json')
assert.equal(new Set(raw.playerIds).size, 576)
assert.equal(new Set(raw.players).size, 576)
const data = buildDataset(raw)
assert.equal(data.chains.size, 2723)
assert.equal(new Set(data.chains.values()).size, 1248)
assert.deepEqual(
  data.chains.get(206730110).map((s) => s.id),
  [206730109, 206730110, 206730111]
)
const pair = raw.rows.filter((r) => [206730109, 206730110].includes(r[0])).sort((a, b) => a[0] - b[0])
for (const [index, value] of [
  [0, 206730112],
  [1, 'EDM'],
  [2, 'CHI'],
  [9, 20674],
  [10, 3],
  [11, 760],
  [12, 'FAC'],
  [13, 28],
  [14, 2],
  [15, 5],
  [16, 0],
]) {
  const rows = structuredClone(pair)
  rows[1][index] = value
  assert.equal(buildDataset({ ...raw, rows }).chains.size, 0)
}
const goals = new Set(raw.rows.filter((r) => r[6] === 'GOAL').map((r) => String(r[0])))
for (const [id, slug] of Object.entries(clips)) {
  assert.ok(goals.has(id))
  assert.match(slug, /^[a-zA-Z0-9-]+$/)
}
assert.equal(Object.keys(clips).length, 1424)
const browser = await chromium.launch({ channel: process.env.QA_BROWSER_CHANNEL ?? 'msedge' })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(15000)
  const url = process.argv[2]
    ? pathToFileURL(process.argv[2]).href
    : process.env.QA_BASE_URL ?? 'http://127.0.0.1:5173/'
  if (url.startsWith('file:')) {
    page.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push(req.url())
    })
    await page.context().setOffline(true)
  }
  const el = (s) => page.locator(s)
  const field = (name) => page.getByLabel(name, { exact: true })
  const btn = (name) => page.getByRole('button', { name, exact: true }).click()
  const go = async (name) => {
    await page.getByRole('link', { name, exact: true }).click()
    await page.getByRole('heading', { name, exact: true }).waitFor()
  }
  const count = async (n) =>
    assert.equal(
      await el('.play-list h2').textContent(),
      n.toLocaleString('en-US') + (n === 1 ? ' play' : ' plays')
    )
  await page.goto(url + '#/players')
  await field('Player').selectOption('Connor McDavid')
  await field('Compare with').selectOption('Gabriel Vilardi')
  await el('button.trait').filter({ hasText: 'Rebounds' }).click()
  await btn('Explore plays')
  await count(data.league.plays.filter((s) => s.shooter === 'Gabriel Vilardi' && s.rebound).length)
  assert.equal(await field('Search shooter').inputValue(), 'Gabriel Vilardi')
  await btn('Player profile')
  assert.equal(await field('Player').inputValue(), 'Gabriel Vilardi')
  await field('Player').selectOption('Elias Pettersson (8483678)')
  await btn('Explore plays')
  await count(data.league.plays.filter((s) => s.shooter === 'Elias Pettersson (8483678)').length)
  await btn('Clear filters')
  await field('Outcome').selectOption('video')
  await count(Object.keys(clips).length)
  await field('Team').selectOption('WPG')
  await field('Search shooter').fill('Vilardi')
  await el('button.play-line').filter({ hasText: '17:26' }).first().click()
  assert.equal(
    await page.getByRole('link', { name: 'NHL highlight', exact: true }).getAttribute('href'),
    'https://www.nhl.com/video/' + clips['212900208']
  )
  assert.match(await el('.play-links a[href*="/htmlreports/"]').getAttribute('href'), /PL021290\.HTM$/)
  await btn('Clear filters')
  await field('Shot pattern').selectOption('linked')
  await field('Search shooter').fill('Pionk')
  await el('button.play-line').filter({ hasText: '12:34' }).click()
  assert.match(await el('.chain strong').innerText(), /3 shots in 2 seconds/)
  await el('.chain div button').last().click()
  assert.equal(await el('.play-inspector h2').innerText(), 'Nino Niederreiter')
  assert.equal(await el('.play-stats .play-outcome').innerText(), 'Miss')
  await btn('3D')
  assert.equal(await el('.event-camera button').last().getAttribute('aria-pressed'), 'true')
  await el('.chain small button').click()
  assert.equal(await el('.play-inspector h2').innerText(), 'Neal Pionk')
  await go('What if')
  await btn('Penalty kill')
  await field('Team').selectOption('VGK')
  await btn('Reset')
  const profile = data.PK.get('VGK')
  const total = profile.total.xg / 1e6
  const expected = total + 0.2 * ((82 * 4.684691) / 89 - 12.249938)
  const result = async (n) =>
    assert.equal(await el('.scenario-row.sum span').last().textContent(), n.toFixed(2))
  await result(expected)
  await field('Share of shots').press('Home')
  await result(total)
  await field('Share of shots').press('End')
  await field('Replace them with').selectOption('-1')
  await result(total - 12.249938)
  await field('Replace them with').selectOption('5')
  assert.match(await el('.scenario-output .tool-note').textContent(), /fewer than 20/)
  await btn('Inspect source plays')
  await count(82)
  await go('Matchup')
  await field('PK team').selectOption('EDM')
  await btn('What if EDM allowed fewer here?')
  assert.equal(await field('Team').inputValue(), 'EDM')
  assert.equal(await page.getByRole('button', { name: 'Penalty kill' }).getAttribute('aria-pressed'), 'true')
  assert.equal(await field('Move shots from').inputValue(), '0')
  for (const width of [1280, 1024, 940, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    for (const name of ['Players', 'What if', 'Play explorer']) {
      await go(name)
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
        0,
        name + ' at ' + width
      )
    }
  }
  assert.deepEqual(errors, [])
  console.log(
    'Verified player IDs, comparison links, 1,424 goal links, 1,248 sequences, scenario estimates, sample fallback and six screen widths.'
  )
} finally {
  await browser.close()
}
