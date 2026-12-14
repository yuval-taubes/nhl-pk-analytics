// NHL totals cover all PP strengths. No shot model inputs are used to score this forecast.
export type GameRow = [number, number, string, string, string, number, number, number, number, number]
export type Game = {
  year: number
  id: number
  date: string
  pp: string
  pk: string
  attempts: number
  goals: number
  covered: boolean
}
type Count = { n: number; g: number }
function add(count: Count, g: Game) {
  count.n += g.attempts
  count.g += g.goals
}
const blank = (): Count => ({ n: 0, g: 0 })
function season() {
  return { league: blank(), PP: new Map<string, Count>(), PK: new Map<string, Count>() }
}
type Season = ReturnType<typeof season>
function observe(store: Season, g: Game) {
  add(store.league, g)
  for (const side of ['PP', 'PK'] as const) {
    const team = side === 'PP' ? g.pp : g.pk
    const row = store[side].get(team) ?? blank()
    add(row, g)
    store[side].set(team, row)
  }
}
function weighted(current = blank(), prior = blank()) {
  return { n: current.n + prior.n / 2, g: current.g + prior.g / 2 }
}
function estimate(current: Season, last: Season, pp: string, pk: string) {
  const pool = weighted(current.league, last.league)
  const base = pool.n ? pool.g / pool.n : 0
  const attack = weighted(current.PP.get(pp), last.PP.get(pp))
  const defense = weighted(current.PK.get(pk), last.PK.get(pk))
  const rate = ({ n, g }: Count) => (g + 120 * base) / (n + 120)
  const offense = rate(attack),
    against = rate(defense)
  const odds = (p: number) => p / (1 - p)
  const combined = base ? (odds(offense) * odds(against)) / odds(base) : 0
  return { base, offense, against, p: combined / (1 + combined), attack, defense }
}
export type Prediction = ReturnType<typeof estimate>
type Scored = { game: Game; prediction: Prediction }
function evaluate(rows: Scored[]) {
  let n = 0,
    goals = 0,
    model = 0,
    league = 0,
    expected = 0
  const games = new Map<number, { n: number; delta: number }>()
  const bins = [0, 0.18, 0.21, 0.24].map((min) => ({ min, n: 0, goals: 0, expected: 0 }))
  for (const {
    game: g,
    prediction: { p, base },
  } of rows) {
    if (!g.attempts) continue
    const loss = (v: number) => g.goals * (1 - v) ** 2 + (g.attempts - g.goals) * v * v
    const a = loss(p),
      b = loss(base)
    model += a
    league += b
    n += g.attempts
    goals += g.goals
    expected += g.attempts * p
    const bin = bins.findLast((x) => p >= x.min)!
    bin.n += g.attempts
    bin.expected += p * g.attempts
    bin.goals += g.goals
    const bucket = games.get(g.id) ?? { n: 0, delta: 0 }
    bucket.n += g.attempts
    bucket.delta += b - a
    games.set(g.id, bucket)
  }
  const gain = n ? (league - model) / n : 0
  const margin = n
    ? (1.96 * Math.sqrt([...games.values()].reduce((a, g) => a + (g.delta - gain * g.n) ** 2, 0))) / n
    : 0
  return { n, goals, expected, model: model / n, league: league / n, gain, margin, bins }
}
export function history(rows: GameRow[]) {
  const games: Game[] = []
  for (const [year, id, date, home, away, h, hg, a, ag, covered] of rows) {
    games.push(
      { year, id, date, pp: home, pk: away, attempts: h, goals: hg, covered: !!covered },
      { year, id, date, pp: away, pk: home, attempts: a, goals: ag, covered: !!covered }
    )
  }
  games.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id)
  const years = new Map<number, Season>()
  const replay = new Map<number, Scored[]>()
  const byDate = new Map<string, Game[]>()
  for (const g of games) {
    const day = byDate.get(g.date) ?? []
    day.push(g)
    byDate.set(g.date, day)
  }
  for (const day of byDate.values()) {
    const year = day[0].year
    const current = years.get(year) ?? season()
    years.set(year, current)
    const last = years.get(year - 1)
    // Freeze every prediction that day before ingesting either side's result.
    if (last) {
      const scored = replay.get(year) ?? []
      for (const g of day) scored.push({ game: g, prediction: estimate(current, last, g.pp, g.pk) })
      replay.set(year, scored)
    }
    for (const g of day) observe(current, g)
  }
  const results = new Map([...replay].map(([year, rows]) => [year, evaluate(rows)]))
  return {
    games,
    replay,
    results,
    forecast: (year: number, pp: string, pk: string) =>
      estimate(years.get(year)!, years.get(year - 1) ?? season(), pp, pk),
  }
}
export type History = ReturnType<typeof history>
