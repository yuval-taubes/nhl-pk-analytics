import { areas, number, percent, share, type Profile, type Shot, type Metric, type Side } from './data'

export type Evidence = 'all' | 'rebound' | 'tip'
export const looks = { all: 'All shots', rebound: 'Rebounds', tip: 'Tips & deflections' }
export function matchesLook(s: Shot, look: Evidence) {
  if (look === 'rebound') return s.rebound
  if (look === 'tip') return s.type === 'Tip-in' || s.type === 'Deflection'
  return true
}
export const countText = (n: number, word: string) => number(n) + ' ' + word + (n === 1 ? '' : 's')
export const locations = [
  'in front of the net',
  'in the high slot',
  'at the point',
  'on the right flank',
  'on the left flank',
  'behind the net',
]
export const chance = (stats: Profile['total']) => (stats.count ? stats.xg / 1e6 / stats.count : 0)
export function summarize(plays: Shot[]) {
  const goals = plays.filter((s) => s.event === 'GOAL').length
  const games = new Set(plays.map((s) => s.game)).size
  const tips = plays.filter((s) => matchesLook(s, 'tip')).length
  const secondChances = plays.filter((s) => matchesLook(s, 'rebound'))
  const rebounds = secondChances.length
  const reboundGoals = secondChances.filter((s) => s.event === 'GOAL').length
  const shooters = new Map<string, { name: string; count: number; goals: number }>()
  for (const s of plays) {
    if (s.shooter === 'Unknown') continue
    const row = shooters.get(s.shooter) ?? { name: s.shooter, count: 0, goals: 0 }
    row.count++
    if (s.event === 'GOAL') row.goals++
    shooters.set(s.shooter, row)
  }
  const leader = [...shooters.values()].sort(
    (a, b) => b.goals - a.goals || b.count - a.count || a.name.localeCompare(b.name)
  )[0]
  return { goals, games, tips, rebounds, reboundGoals, leader }
}
export function readZone(
  primary: Profile,
  league: Profile,
  opponent: Profile | undefined,
  zone: number,
  side: Side,
  team: string,
  pp: string,
  pk: string,
  metric: Metric
) {
  const region = primary.zones[zone],
    location = locations[zone],
    name = ['Net-front', 'High-slot', 'Point', 'Right-flank', 'Left-flank', 'Behind-the-net'][zone]
  const pct = (p: Profile) => share(p.zones[zone], p.total, metric)
  const unit = metric === 'count' ? 'shots' : 'expected goals'
  const avg = chance(region)
  const typical = chance(primary.total)
  const small = region.count < 20
  if (opponent) {
    const defense = opponent.zones[zone]
    const title =
      small || defense.count < 20
        ? 'Few shots ' + location
        : 'Can ' + pk + ' limit ' + pp + ' ' + location + '?'
    const text =
      'This area accounts for ' +
      percent(pct(primary)) +
      ' of ' +
      pp +
      '’s power-play ' +
      unit +
      ' and ' +
      percent(pct(opponent)) +
      ' of the ' +
      unit +
      ' ' +
      pk +
      ' allows shorthanded. The NHL average is ' +
      percent(pct(league)) +
      '.'
    return { title, text }
  }
  if (!region.count)
    return {
      title: 'No shots recorded ' + location,
      text: 'Try a different area or check the opposing team.',
    }
  const subject = primary === league ? 'NHL' : team + (side === 'PK' ? ' penalty kill' : ' power play')
  const quality = avg / typical
  const title = small
    ? areas[zone] + ' · ' + countText(region.count, 'shot')
    : metric === 'count'
    ? subject + ' · ' + percent(pct(primary)) + ' of shots ' + location
    : quality >= 1.15
    ? name + ' shots carry ' + quality.toFixed(1) + '× the average scoring chance'
    : quality <= 0.85
    ? name + ' shots carry ' + Math.round(100 * (1 - quality)) + '% less danger than average'
    : name + ' shots have close to average scoring odds'
  const comparison =
    primary === league
      ? 'all 5-on-4 shots'
      : side === 'PK'
      ? 'all shots ' + team + ' faced shorthanded'
      : 'all ' + team + ' power-play shots'
  const text =
    'Estimated scoring chance per shot ' +
    location +
    ' is ' +
    percent(avg) +
    ', compared with ' +
    percent(typical) +
    ' across ' +
    comparison +
    '.'
  return {
    title,
    text: small ? 'Too few shots to judge a pattern. Review the individual plays below.' : text,
  }
}
