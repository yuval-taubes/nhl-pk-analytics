import { history, type GameRow } from './history.ts'
export const seasonLabel = (year: number) => year + '–' + String(year + 1).slice(-2)
export const seasons = [2026, 2025, 2024, 2023, 2022, 2021]
export const areas = ['Net front', 'High slot', 'Point', 'Right flank', 'Left flank', 'Behind net']
export const number = (n: number) => n.toLocaleString('en-US')
export const percent = (n: number) => (n > 0 && n < 0.0005 ? '<0.1%' : (n * 100).toFixed(1) + '%')
export const xgText = (n: number) => (n / 1e6).toFixed(n && n < 100000 ? 3 : 1)
export type Side = 'PP' | 'PK'
export type Metric = 'xg' | 'count'
export type View = 'map' | 'matchup' | 'plays' | 'players' | 'scenario' | 'trends'
export const views = {
  map: 'Danger map',
  matchup: 'Matchup',
  plays: 'Play explorer',
  players: 'Players',
  scenario: 'What if',
  trends: 'Trends',
}

export function areaAt(x: number, y: number) {
  if (x > 89) return 5
  if (x >= 75 && Math.abs(y) <= 10) return 0
  if (x < 55) return 2
  if (Math.abs(y) <= 14) return 1
  return y < 0 ? 3 : 4
}

export const eventNames: Record<string, string> = {
  GOAL: 'Goal',
  SHOT: 'Save',
  MISS: 'Miss',
  FAC: 'Faceoff',
  BLOCK: 'Blocked shot',
  GIVE: 'Giveaway',
  HIT: 'Hit',
  TAKE: 'Takeaway',
  DELPEN: 'Delayed penalty',
}
export const shotNames: Record<string, string> = {
  SNAP: 'Snap shot',
  WRIST: 'Wrist shot',
  TIP: 'Tip-in',
  DEFL: 'Deflection',
  BACK: 'Backhand',
  WRAP: 'Wraparound',
  SLAP: 'Slap shot',
}
type Row = [
  number,
  string,
  string,
  number,
  number,
  number,
  string,
  number,
  string,
  number,
  number,
  number,
  string,
  number,
  number,
  number,
  number,
  number
]
function decode(row: Row, players: string[], year: number) {
  const [
    id,
    PP,
    PK,
    x,
    y,
    xg,
    event,
    shooter,
    type,
    game,
    period,
    seconds,
    previous,
    px,
    py,
    delay,
    rebound,
    home,
  ] = row
  return {
    id,
    PP,
    PK,
    x,
    y,
    xg,
    event,
    shooter: players[shooter],
    year,
    type: shotNames[type] || 'Unspecified shot',
    game,
    period,
    seconds,
    previous,
    px,
    py,
    delay,
    rebound: !!rebound,
    home: !!home,
    area: areaAt(x, y),
    previousLocated: previous === 'FAC' || px !== 0 || py !== 0,
  }
}
export type Shot = ReturnType<typeof decode>
const empty = () => ({ count: 0, xg: 0, goals: 0 })
type Stats = ReturnType<typeof empty>
export const cells = Array.from({ length: 315 }, (_, i) => {
  const x = 27.5 + 5 * Math.floor(i / 21)
  const y = 4 * ((i % 21) - 10)
  return { x, y, area: areaAt(x, y) }
})
export function profile(plays: Shot[]) {
  const zones = areas.map(empty),
    bins = cells.map(empty),
    total = empty()
  for (const play of plays) {
    const lane = Math.sign(play.y) * Math.ceil((Math.abs(play.y) - 2) / 4)
    const bin = Math.floor((play.x - 25) / 5) * 21 + lane + 10
    for (const group of [zones[play.area], bins[bin], total]) {
      group.count++
      group.xg += play.xg
      if (play.event === 'GOAL') group.goals++
    }
  }
  return { zones, bins, total, plays }
}
export type Profile = ReturnType<typeof profile>
export function share(stats: Stats, total: Stats, metric: Metric) {
  return total[metric] ? stats[metric] / total[metric] : 0
}
// The export is sorted by game and event ID, newest first. Only connect
// attempts when the second shot independently identifies the first.
function linkRebounds(plays: Shot[]) {
  const chains = new Map<number, Shot[]>()
  for (let i = plays.length - 2; i >= 0; i--) {
    const next = plays[i],
      first = plays[i + 1]
    if (
      !next.rebound ||
      next.game !== first.game ||
      next.period !== first.period ||
      next.PP !== first.PP ||
      next.PK !== first.PK ||
      next.id !== first.id + 1 ||
      first.event === 'GOAL' ||
      first.event !== next.previous ||
      next.px !== first.x ||
      next.py !== first.y ||
      next.delay < 0 ||
      next.delay > 3 ||
      first.seconds - next.seconds !== next.delay
    )
      continue
    const chain = chains.get(first.id) ?? [first]
    chain.push(next)
    chains.set(first.id, chain)
    chains.set(next.id, chain)
  }
  return chains
}
export function buildDataset(payload: { players: string[]; rows: Row[]; season: number }) {
  if (!seasons.includes(payload.season) || !payload.rows.length) throw Error('Missing season data')
  const plays = payload.rows
    .map((row) => decode(row, payload.players, payload.season))
    .sort((a, b) => b.game - a.game || b.id - a.id)
  const teams = Array.from(new Set(plays.map((p) => p.PP))).sort()
  const league = profile(plays)
  const bySide = (side: Side) => new Map(teams.map((t) => [t, profile(plays.filter((p) => p[side] === t))]))
  return {
    year: payload.season,
    teams,
    league,
    chains: linkRebounds(plays),
    PP: bySide('PP'),
    PK: bySide('PK'),
  }
}
export type Dataset = ReturnType<typeof buildDataset>

const requests = new Map<number, Promise<Dataset>>()
async function readData(name: string) {
  const embedded = document.getElementById('pk-' + name)?.textContent
  if (embedded) return JSON.parse(embedded)
  const response = await fetch(import.meta.env.BASE_URL + 'data/' + name + '.json')
  if (!response.ok) throw Error('Missing data for ' + name)
  return response.json()
}
let schedule: Promise<ReturnType<typeof history>> | undefined
export function loadSchedule() {
  schedule ??= readData('games')
    .then((rows: GameRow[]) => history(rows))
    .catch((error) => {
      schedule = undefined
      throw error
    })
  return schedule
}
export function loadPlays(year: number) {
  const cached = requests.get(year)
  if (cached) return cached
  const request = readData('plays-' + year)
    .then((payload) => {
      if (payload.season !== year) throw Error('Season mismatch')
      return buildDataset(payload)
    })
    .catch((error) => {
      requests.delete(year)
      throw error
    })
  requests.set(year, request)
  return request
}
