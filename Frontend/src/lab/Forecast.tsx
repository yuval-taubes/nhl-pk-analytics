import { useState } from 'react'
import { areas, type Dataset, percent, number, seasonLabel } from './data'
import type { History } from './history'

export default function Forecast({
  history,
  data,
  year,
  pp,
  pk,
}: {
  data: Dataset
  history: History
  year: number
  pp: string
  pk: string
}) {
  const meetings = history.replay.get(year)?.filter((r) => r.game.pp === pp && r.game.pk === pk) ?? []
  const [date, setDate] = useState('')
  const selected = meetings.find((r) => r.game.date === date)
  const forecast = selected?.prediction ?? history.forecast(year, pp, pk)
  const { p, base, offense, against } = forecast
  const test = history.results.get(year)
  const last = history.games.filter((g) => g.year === year).at(-1)!
  const eligible = new Set(
    history.games.filter((g) => g.year === year && (!selected || g.date < date)).map((g) => g.id)
  )
  const attack = data.PP.get(pp)!.plays.filter((s) => eligible.has(s.game))
  const defense = data.PK.get(pk)!.plays.filter((s) => eligible.has(s.game))
  const zoneStats = areas
    .map((name, i) => {
      const share = (shots: typeof attack) =>
        shots.filter((s) => s.area === i).reduce((n, s) => n + s.xg, 0) /
        (shots.reduce((n, s) => n + s.xg, 0) || 1)
      const created = share(attack),
        allowed = share(defense)
      return { name, created, allowed, overlap: Math.min(created, allowed) }
    })
    .sort((a, b) => b.overlap - a.overlap)
  const top = zoneStats[0]
  const players = new Map<string, number>()
  for (const s of attack)
    if (s.shooter !== 'Unknown') players.set(s.shooter, (players.get(s.shooter) ?? 0) + s.xg)
  const leader = [...players].sort((a, b) => b[1] - a[1])[0]
  return (
    <section className="forecast tool-panel">
      <div className="forecast-top">
        <div>
          <small>All power plays · NHL game totals</small>
          <h2>
            {pp} vs {pk} · {percent(p)} chance to score per power play
          </h2>
          <p>
            {selected
              ? 'Pregame estimate using earlier dates only.'
              : 'Estimate for a hypothetical meeting after ' + last.date + '.'}{' '}
            League baseline {percent(base)}.
          </p>
        </div>
        <label>
          Forecast date
          <select
            aria-label="Forecast date"
            value={selected ? date : ''}
            onChange={(e) => setDate(e.target.value)}
          >
            <option value="">After {last.date}</option>
            {meetings.map(({ game }) => (
              <option key={game.id} value={game.date}>
                Before {game.date}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="forecast-facts">
        <div>
          <span>{pp} PP · adjusted</span>
          <strong>{percent(offense)}</strong>
        </div>
        <div>
          <span>{pk} PK · allowed, adjusted</span>
          <strong>{percent(against)}</strong>
        </div>
        <div>
          <span>{selected ? 'Actual result that night' : 'Per 3 opportunities'}</span>
          <strong>
            {selected
              ? selected.game.goals +
                (selected.game.goals === 1 ? ' goal on ' : ' goals on ') +
                selected.game.attempts +
                (selected.game.attempts === 1 ? ' chance' : ' chances')
              : (p * 3).toFixed(2) + ' goals on average'}
          </strong>
        </div>
      </div>
      <p className="tool-note">
        The estimate applies to one power-play opportunity at any strength. The 5-on-4 tendencies below use
        shots recorded before the cutoff and are descriptive only.
      </p>
      {attack.length >= 20 && defense.length >= 20 && leader && top.overlap > 0 ? (
        <div className="forecast-targets">
          <div>
            <strong>Most shared danger · {top.name}</strong>
            <span>
              {percent(top.created)} of {pp} xG created and {percent(top.allowed)} of {pk} xG allowed. Based
              on {attack.length} and {defense.length} attempts.
            </span>
          </div>
          <div>
            <strong>
              {pp} xG leader · {leader[0]}
            </strong>
            <span>
              {(leader[1] / 1e6).toFixed(2)} expected goals on{' '}
              {attack.filter((s) => s.shooter === leader[0]).length} attempts. Lineup availability is unknown.
            </span>
          </div>
        </div>
      ) : (
        <p>Too few earlier attempts to compare 5-on-4 tendencies.</p>
      )}
      {test ? (
        <details className="model-review">
          <summary>
            Backtest · {number(test.n)} opportunities ·{' '}
            {Math.abs(test.gain) <= test.margin
              ? 'No clear advantage'
              : test.gain > 0
              ? 'Model ahead of league baseline'
              : 'League baseline ahead'}
          </summary>
          <p>
            We froze each date’s predictions before counting its results. The Brier score measures squared
            probability error per opportunity. Lower is better.
          </p>
          <div className="test-table">
            <b>Season</b>
            <b>Chances</b>
            <b>Model</b>
            <b>League</b>
            {[...history.results]
              .filter(([y]) => y <= year)
              .map(([y, r]) => (
                <div className={year === y ? 'current' : ''} key={y}>
                  <span>
                    {seasonLabel(y)}
                    {y === 2026 ? '*' : ''}
                  </span>
                  <span>{number(r.n)}</span>
                  <span>{r.model.toFixed(5)}</span>
                  <span>{r.league.toFixed(5)}</span>
                </div>
              ))}
          </div>
          <p>
            {seasonLabel(year)} · Predicted {percent(test.expected / test.n)} overall, observed{' '}
            {percent(test.goals / test.n)}. Estimated improvement over the baseline {test.gain.toFixed(5)} ±{' '}
            {test.margin.toFixed(5)} (approximate 95% margin by game).
          </p>
          <div className="test-table">
            <b>Estimate</b>
            <b>Chances</b>
            <b>Predicted</b>
            <b>Actual</b>
            {test.bins.map((bin, i) => (
              <div key={i}>
                <span>{['<18%', '18–21%', '21–24%', '24%+'][i]}</span>
                <span>{number(bin.n)}</span>
                <span>{bin.n ? percent(bin.expected / bin.n) : '—'}</span>
                <span>{bin.n ? percent(bin.goals / bin.n) : '—'}</span>
              </div>
            ))}
          </div>
          <p className="tool-note">
            Confidence applies to the season comparison. Individual games can vary widely. Earlier seasons use
            the same rule. Rates include half-weighted prior-season results and 120 league-average
            opportunities to temper small samples.
          </p>
        </details>
      ) : (
        <p className="tool-note">2021–22 is the starting season. Pregame testing starts in 2022–23.</p>
      )}
    </section>
  )
}
