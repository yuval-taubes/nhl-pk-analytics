import { useState } from 'react'
import { ArrowRight, RotateCcw } from 'lucide-react'
import { areas, number, percent, type Profile, type Side } from './data'
import { chance, locations } from './evidence'

type Props = {
  source: Profile
  league: Profile
  zone: number
  side: Side
  team: string
  setZone: (v: number) => void
  explore: () => void
}
const decimal = (v: number) =>
  v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export default function Scenario({ source, league, zone, side, team, setZone, explore }: Props) {
  const [target, setTarget] = useState(2)
  const [pct, setPct] = useState(20)
  const destination = target === zone ? (zone === 2 ? 0 : 2) : target
  const remove = destination < 0
  const start = source.zones[zone]
  const useLeague = !remove && source.zones[destination].count < 20
  const end = remove ? undefined : (useLeague ? league : source).zones[destination]
  const moved = (start.count * pct) / 100
  const cost = chance(start)
  const rate = end ? chance(end) : 0
  const delta = moved * (rate - cost)
  const total = source.total.xg / 1e6
  const after = source.zones.map(
    (s, i) => s.xg / 1e6 + (i === destination ? moved * rate : 0) - (i === zone ? moved * cost : 0)
  )
  const max = Math.max(...after, ...source.zones.map((s) => s.xg / 1e6))
  const verb = side === 'PK' ? 'allowed' : 'created'
  const change = delta < 0 ? 'fewer' : delta > 0 ? 'more' : ''
  const label = team + ' ' + side
  return (
    <div className="scenario-grid">
      <section className="tool-panel inputs">
        <h2>Change the shot mix</h2>
        <p>
          {team === 'NHL' ? 'What if teams across the league' : 'What if ' + team} {verb} fewer shots from one
          area over the season?
        </p>
        <label>
          Move shots from
          <select
            aria-label="Move shots from"
            value={zone}
            onChange={(e) => {
              setTarget(destination)
              setZone(+e.target.value)
            }}
          >
            {areas.map((a, i) => (
              <option key={a} value={i}>
                {a} · {number(source.zones[i].count)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Replace them with
          <select
            aria-label="Replace them with"
            value={destination}
            onChange={(e) => setTarget(+e.target.value)}
          >
            {areas.map(
              (a, i) =>
                i !== zone && (
                  <option key={a} value={i}>
                    {a}
                  </option>
                )
            )}
            <option value="-1">No replacement shot</option>
          </select>
        </label>
        <label>
          <span>
            Share of {areas[zone].toLowerCase()} shots <b>{pct}%</b>
          </span>
          <input
            type="range"
            aria-label="Share of shots"
            min={0}
            max={100}
            value={pct}
            onChange={(e) => setPct(+e.target.value)}
          />
        </label>
        <p className="tool-note">
          {moved.toFixed(2)} of {number(start.count)} attempts {remove ? 'removed' : 'moved'}. Fractional
          attempts keep the estimate proportional.
        </p>
        <div className="scenario-actions">
          <button className="ice-cta" disabled={!start.count} onClick={explore}>
            Inspect source plays <ArrowRight size={16} />
          </button>
          <button
            className="ice-btn"
            onClick={() => {
              setZone(0)
              setTarget(2)
              setPct(20)
            }}
          >
            <RotateCcw size={15} /> Reset
          </button>
        </div>
      </section>
      <section className="tool-panel scenario-output">
        <div aria-live="polite">
          <span>{label} · Season estimate</span>
          <h2>
            {!start.count
              ? 'No attempts here'
              : delta === 0
              ? 'No change in expected goals'
              : (Math.abs(delta) < 0.005 ? 'Under 0.01' : decimal(Math.abs(delta))) +
                ' ' +
                change +
                ' expected goals ' +
                verb}
          </h2>
          <p>
            {!start.count ? (
              'Choose another source area.'
            ) : (
              <>
                Shots {locations[zone]} average a {percent(cost)} scoring chance.{' '}
                {remove
                  ? 'Each removed attempt takes that chance away.'
                  : 'Shots ' + locations[destination] + ' average ' + percent(rate) + '.'}{' '}
                {delta !== 0 && (
                  <>
                    That’s{' '}
                    {Math.abs((delta * 100) / source.total.count) < 0.005
                      ? 'under 0.01'
                      : decimal(Math.abs((delta * 100) / source.total.count))}{' '}
                    {change} xG per 100 original attempts.
                  </>
                )}
              </>
            )}
          </p>
        </div>
        <div className="scenario-row headings">
          <span>Expected goals</span>
          <span>Original</span>
          <span>What if</span>
        </div>
        {areas.map((a, i) => (
          <div key={a} className={'scenario-row' + (i === zone || i === destination ? ' affected' : '')}>
            <span>{a}</span>
            <div>
              {[source.zones[i].xg / 1e6, after[i]].map((v, j) => (
                <i key={j} style={{ width: Math.max(0, (100 * v) / max) + '%' }} />
              ))}
            </div>
            <span>{decimal(source.zones[i].xg / 1e6)}</span>
            <span>{decimal(after[i])}</span>
          </div>
        ))}
        <div className="scenario-row sum">
          <span>Total xG</span>
          <span>{decimal(total)}</span>
          <span>{decimal(total + delta)}</span>
        </div>
        <p className="tool-note">
          {start.count < 20 ? 'Small source sample. ' : ''}
          {end && (
            <>
              Replacement rate uses {number(end.count)} {useLeague ? 'league' : label} attempts{' '}
              {locations[destination]}. {useLeague ? 'This team has fewer than 20 there. ' : ''}
            </>
          )}
          All other shots stay fixed. This exercise cannot predict actual goals or how opponents would adjust.
        </p>
      </section>
    </div>
  )
}
