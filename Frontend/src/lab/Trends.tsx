import { useState, useEffect, useMemo } from 'react'
import { ArrowRight, Pause, Play } from 'lucide-react'
import { areas, percent, profile, seasonLabel, type Side, type Dataset, type Metric, type Shot } from './data'
import type { History, Game } from './history'
import Rink from './Rink'

function summarize(games: Game[], byGame: Map<number, Shot[]>) {
  const covered = games.filter((g) => g.covered)
  const shots = covered.flatMap((g) => byGame.get(g.id) ?? [])
  const xg = shots.reduce((sum, s) => sum + s.xg / 1e6, 0)
  return {
    shots,
    games: covered.length,
    rate: covered.length ? xg / covered.length : 0,
    volume: covered.length ? shots.length / covered.length : 0,
    goals: shots.filter((p) => p.event === 'GOAL').length,
    net: shots.filter((p) => p.area === 0).length,
  }
}
type Props = { data: Dataset; history: History; side: Side; team: string; explore: (ids: number[]) => void }
export default function Trends({ data, history, side, team, explore }: Props) {
  const games = useMemo(
    () => history.games.filter((g) => g.year === data.year && (side === 'PP' ? g.pp : g.pk) === team),
    [data, history, side, team]
  )
  const byGame = useMemo(() => {
    const groups = new Map<number, Shot[]>()
    for (const p of data[side].get(team)!.plays) {
      const shots = groups.get(p.game) ?? []
      shots.push(p)
      groups.set(p.game, shots)
    }
    return groups
  }, [team, side, data])
  const [size, setSize] = useState(10)
  const [end, setEnd] = useState(games.length)
  const [running, setRunning] = useState(false)
  const [metric, setMetric] = useState<Metric>('xg')
  const [zone, setZone] = useState(-1)
  const [split, setSplit] = useState(false)
  const [date, setDate] = useState(games[Math.floor(games.length / 2)].date)
  const [baseline, compare] = useState('season')
  const start = split ? games.findIndex((g) => g.date >= date) : end - size
  const selected = split ? games.slice(start) : games.slice(start, end)
  const reference = split
    ? games.slice(0, start)
    : baseline === 'season'
    ? games
    : games.slice(Math.max(0, start - size), start)
  const a = summarize(selected, byGame),
    b = summarize(reference, byGame)
  const map = profile(a.shots)
  const series = useMemo(
    () =>
      games
        .slice(size - 1)
        .map((g, i) => ({ date: g.date, rate: summarize(games.slice(i, i + size), byGame).rate })),
    [games, size, byGame]
  )
  const max = Math.max(...series.map((p) => p.rate), b.rate, 0.01)
  useEffect(() => {
    if (!running) return
    const id = window.setTimeout(() => {
      if (end >= games.length) setRunning(false)
      else setEnd(end + 1)
    }, 650)
    return () => window.clearTimeout(id)
  }, [running, end, games.length])
  const diff = a.rate - b.rate
  const action = side === 'PK' ? 'allowed' : 'created'
  const label = split ? 'Before' : baseline === 'season' ? 'Season' : 'Previous'
  const stat = (v: typeof a) => [
    String(v.games),
    v.rate.toFixed(2),
    v.volume.toFixed(1),
    v.shots.length ? percent(v.net / v.shots.length) : '—',
    String(v.goals),
  ]
  const left = stat(a),
    right = stat(b)
  const total = a.shots.length
  return (
    <div className="trend-grid">
      <div className="trend-main">
        <section className="tool-panel trend-chart">
          <div className="trend-controls">
            <div className="ice-switch compact">
              {[5, 10, 20].map((n) => (
                <button
                  key={n}
                  disabled={n > games.length}
                  aria-pressed={!split && size === n}
                  onClick={() => {
                    setSize(n)
                    setRunning(false)
                    setSplit(false)
                    setEnd(games.length)
                  }}
                >
                  {n} games
                </button>
              ))}
              <button
                aria-pressed={split}
                onClick={() => {
                  setSplit(true)
                  setRunning(false)
                }}
              >
                By date
              </button>
            </div>
            {split ? (
              <input
                type="date"
                aria-label="Split date"
                min={games[1].date}
                max={games.at(-1)!.date}
                value={date}
                onChange={(e) => {
                  const d = e.target.value
                  if (d > games[0].date && d <= games.at(-1)!.date) setDate(d)
                }}
              />
            ) : (
              <select aria-label="Compare period" value={baseline} onChange={(e) => compare(e.target.value)}>
                <option value="season">vs season</option>
                <option value="prior">vs previous games</option>
              </select>
            )}
          </div>
          <div className="trend-line">
            <b>{split ? 'On or after ' + date : selected[0].date + ' → ' + selected.at(-1)!.date}</b>
            <span>
              {split ? 'Since split' : size + '-game average'} · xG {action} per game
            </span>
          </div>
          {!split && (
            <>
              <div className="spark">
                {series.map((p, i) => (
                  <button
                    key={p.date}
                    title={p.date + ' · ' + p.rate.toFixed(2) + ' xG/game'}
                    aria-label={'Through ' + p.date}
                    aria-pressed={end === i + size}
                    tabIndex={-1}
                    onClick={() => {
                      setRunning(false)
                      setEnd(i + size)
                    }}
                  >
                    <i style={{ height: (100 * p.rate) / max + '%' }} />
                  </button>
                ))}
                {b.games > 0 && b.rate <= max && <span style={{ bottom: (100 * b.rate) / max + '%' }} />}
              </div>
              <div className="scrub">
                <button
                  className="ice-btn"
                  aria-label={running ? 'Pause trend' : 'Play trend'}
                  onClick={() => {
                    if (!running && end === games.length) setEnd(size)
                    setRunning(!running)
                  }}
                >
                  {running ? <Pause size={16} /> : <Play size={16} />}
                </button>
                <input
                  type="range"
                  aria-label="Through game"
                  min={size}
                  max={games.length}
                  value={end}
                  onChange={(e) => {
                    setRunning(false)
                    setEnd(+e.target.value)
                  }}
                />
                <span>
                  Game {end} / {games.length}
                </span>
              </div>
            </>
          )}
        </section>
        <Rink primary={map} metric={metric} selectMetric={setMetric} focus={zone} onArea={setZone} />
      </div>
      <section className="tool-panel trend-summary">
        <small>
          {team} {side} · {seasonLabel(data.year)}
        </small>
        <h2>
          {!a.games || !b.games
            ? 'Choose two periods with data'
            : Math.abs(diff) < 0.005
            ? 'Similar danger per game'
            : team +
              ' ' +
              action +
              ' ' +
              Math.abs(diff).toFixed(2) +
              (diff > 0 ? ' more' : ' fewer') +
              ' xG per game'}
        </h2>
        <p>
          {b.games ? (
            <>
              Compared with{' '}
              {label === 'Season'
                ? 'the selected season'
                : reference[0].date + ' to ' + reference.at(-1)!.date}
              . {a.shots.length < 20 || b.shots.length < 20 ? 'Small sample. ' : ''}Game averages include
              games without a qualifying shot.
            </>
          ) : (
            'Move forward to compare with earlier games.'
          )}
        </p>
        <div className="trend-stats">
          <div>
            <span>5-on-4</span>
            <b>{split ? 'After' : 'Selected'}</b>
            <b>{label}</b>
          </div>
          {['Games', 'xG / game', 'Shots / game', 'Net-front share', 'Goals (total)'].map((key, i) => (
            <div key={key}>
              <span>{key}</span>
              <b>{a.games ? left[i] : '—'}</b>
              <b>{b.games ? right[i] : '—'}</b>
            </div>
          ))}
        </div>
        <p className="tool-note">
          {selected.length > a.games || reference.length > b.games
            ? 'Games missing from the shot archive are excluded. '
            : ''}
          More power-play time can also change these numbers.{' '}
          {split
            ? 'The later group includes the chosen date.'
            : 'Each bar ends one game later. The dashed line shows the comparison rate.'}
        </p>
        <div className="trend-detail">
          <h3>{zone < 0 ? 'Where the danger came from' : areas[zone]}</h3>
          {zone < 0 ? (
            <p>Select a column on the rink to inspect that area.</p>
          ) : (
            <p>
              {map.zones[zone].count} of {total} attempts · {(map.zones[zone].xg / 1e6).toFixed(2)} xG
            </p>
          )}
          <button
            className="ice-cta"
            disabled={!total}
            onClick={() => explore(selected.filter((g) => g.covered).map((g) => g.id))}
          >
            Explore all {total} shots <ArrowRight size={16} />
          </button>
        </div>
      </section>
    </div>
  )
}
