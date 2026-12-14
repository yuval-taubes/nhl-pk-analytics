import { useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { seasonLabel, areas, percent, profile, xgText, type Shot, type Metric, type Profile } from './data'
import { chance, countText, matchesLook, locations, type Evidence } from './evidence'
import Rink from './Rink'

function shooters(plays: Shot[]) {
  const groups = new Map<string, Shot[]>()
  for (const p of plays) {
    if (p.shooter === 'Unknown') continue
    const rows = groups.get(p.shooter) ?? []
    rows.push(p)
    groups.set(p.shooter, rows)
  }
  return Array.from(groups, ([name, rows]) => {
    const clubs = [...new Set(rows.map((s) => s.PP))]
    const counts = areas.map((_, area) => rows.filter((s) => s.area === area).length)
    const tips = rows.filter((s) => matchesLook(s, 'tip')).length
    const rebounds = rows.filter((s) => s.rebound).length
    const rates = [...counts, tips, rebounds].map((n) => n / rows.length)
    return { name, rows, clubs, counts, rates }
  }).sort((a, b) => a.name.localeCompare(b.name))
}
type Shooter = ReturnType<typeof shooters>[number]
function rank(person: Shooter, peers: Shooter[], i: number) {
  if (person.rows.length < 20) return '—'
  const value = person.rates[i]
  const below = peers.filter((p) => p.rates[i] < value).length
  return Math.round((100 * below) / (peers.length - 1))
}

type Props = {
  league: Profile
  team: string
  player: string
  setPlayer: (s: string) => void
  rival: string
  setRival: (s: string) => void
  explore: (name: string, area: number, look: Evidence) => void
}
const traits = [...areas, 'Tips & deflections', 'Rebounds']
export default function Players({ league, team, player, setPlayer, rival, setRival, explore }: Props) {
  const list = useMemo(() => shooters(league.plays), [league])
  const peers = list.filter((p) => p.rows.length >= 20)
  const leaders = list.filter((p) => p.clubs.includes(team)).sort((a, b) => b.rows.length - a.rows.length)
  const first = list.find((p) => p.name === player) ?? leaders[0]
  const second =
    list.find((p) => p.name === rival && p !== first) ??
    leaders.find((p) => p !== first) ??
    list.find((p) => p !== first)!
  const [which, setWhich] = useState(0)
  const [metric, setMetric] = useState<Metric>('count')
  const [trait, select] = useState(-1)
  const both = [first, second]
  const current = both[which]
  const primary = profile(current.rows)
  const focus = trait < areas.length ? trait : -1
  const look = trait === 6 ? 'tip' : trait === 7 ? 'rebound' : 'all'
  const filtered =
    trait < 0
      ? primary
      : profile(current.rows.filter((s) => (focus === -1 || s.area === focus) && matchesLook(s, look)))
  const top = current.counts.indexOf(Math.max(...current.counts))
  const { count, goals, xg } = filtered.total
  const label = trait < 0 ? 'All attempts' : traits[trait]
  return (
    <main className="ice-lab lab-players">
      <div className="ice-title">
        <div>
          <h1>Players</h1>
          <div className="ice-sub">
            {seasonLabel(league.plays[0].year)} regular season <i>/</i> 5 on 4 <i>/</i> All clubs combined
          </div>
        </div>
        <div className="player-pick">
          {both.map((p, i) => (
            <label key={i}>
              <b>{i ? 'B' : 'A'}</b>
              <select
                aria-label={i ? 'Compare with' : 'Player'}
                value={p.name}
                onChange={(e) => {
                  if (i) setRival(e.target.value)
                  else {
                    setPlayer(e.target.value)
                    setRival(second.name)
                  }
                  setWhich(i)
                  select(-1)
                }}
              >
                {list.map((a) => (
                  <option key={a.name} value={a.name} disabled={a === both[1 - i]}>
                    {a.name} · {a.clubs.join('/')}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </div>
      <div className="player-grid">
        <div className="player-map">
          <div className="tool-panel player-head">
            <div className="player-tabs">
              {both.map((p, i) => (
                <button key={i} aria-pressed={i === which} onClick={() => setWhich(i)}>
                  <b>{i ? 'B' : 'A'}</b> {p.name}
                </button>
              ))}
            </div>
            <p>
              {current.rows.length < 20 ? 'Small sample. ' : ''}
              {current.counts[top]} of {current.rows.length} attempts ({percent(current.rates[top])}) came{' '}
              {locations[top]}. The league takes {percent(league.zones[top].count / league.total.count)} of
              its shots there.
            </p>
            {trait >= 0 && (
              <p className="selection">
                {focus < 0 ? 'Showing' : 'Highlighting'} {label.toLowerCase()} · {countText(count, 'attempt')}{' '}
                · {countText(goals, 'goal')}
              </p>
            )}
          </div>
          <Rink
            primary={look === 'all' ? primary : filtered}
            metric={metric}
            selectMetric={setMetric}
            onArea={select}
            focus={focus}
          />
        </div>
        <section className="tool-panel fingerprint">
          <h2>Shot profile</h2>
          <div className="trait headings">
            <span>Share of shots</span>
            <span>
              A <small>Peers</small>
            </span>
            <span>
              B <small>Peers</small>
            </span>
          </div>
          {traits.map((title, i) => (
            <button
              className="trait"
              aria-pressed={trait === i}
              key={title}
              onClick={() => select(i === trait ? -1 : i)}
            >
              <span>{title}</span>
              {both.map((p) => (
                <span key={p.name}>
                  {percent(p.rates[i])}
                  <small>{p.rows.length < 20 ? '—' : rank(p, peers, i) + '%'}</small>
                  <i style={{ width: 100 * p.rates[i] + '%' }} />
                </span>
              ))}
            </button>
          ))}
          <p className="tool-note">
            The colored percentile shows how many peers take a smaller share of their shots this way. Ranked
            among {peers.length} shooters with 20+ attempts. Tips and rebounds can overlap.
          </p>
          <div className="trait-detail" aria-live="polite">
            <h3>
              {current.name} · {label}
            </h3>
            <p>
              {countText(count, 'attempt')} · {countText(goals, 'goal')} · {xgText(xg)} xG
              {count > 0 ? ' · ' + percent(chance(filtered.total)) + ' chance per shot' : ''}
            </p>
            <div>
              <button
                className="ice-cta"
                disabled={!count}
                onClick={() => explore(current.name, focus, look)}
              >
                Explore plays <ArrowRight size={17} />
              </button>
              {trait !== -1 && (
                <button className="ice-btn" onClick={() => select(-1)}>
                  All attempts
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
      <footer className="lab-credit">
        <a href="https://moneypuck.com/data.htm" target="_blank" rel="noreferrer">
          MoneyPuck.com
        </a>{' '}
        · Regular season {league.plays[0].year === 2026 ? ' · Partial coverage' : ''}
      </footer>
    </main>
  )
}
