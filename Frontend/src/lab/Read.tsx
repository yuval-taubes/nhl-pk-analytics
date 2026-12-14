import { useMemo } from 'react'
import { ArrowRight, BookOpen } from 'lucide-react'
import { type Profile, type Side, type Metric } from './data'
import { countText, readZone, summarize, type Evidence } from './evidence'
import type { Scope } from './Explorer'

export type Explore = (scope: Scope, look?: Evidence, shooter?: string) => void

type Props = {
  primary: Profile
  league: Profile
  opponent?: Profile
  team: string
  side: Side
  pp: string
  pk: string
  zone: number
  metric: Metric
  explore: Explore
}

export default function Read({
  primary,
  league,
  opponent,
  team,
  side,
  pp,
  pk,
  zone,
  metric,
  explore,
}: Props) {
  const { title, text } = readZone(primary, league, opponent, zone, side, team, pp, pk, metric)
  const stats = useMemo(() => summarize(primary.plays.filter((p) => p.area === zone)), [primary, zone])
  const meetings = useMemo(
    () => (opponent ? primary.plays.filter((s) => s.PK === pk && s.area === zone) : []),
    [primary, opponent, pk, zone]
  )
  const actual = useMemo(() => summarize(meetings), [meetings])
  const scope = opponent || side === 'PP' ? 'pp' : 'pk'
  const context = opponent ? pp : team
  const leader = stats.leader
  const player = leader && leader.goals > 0 && context !== 'NHL' && scope === 'pp' ? leader : undefined
  const sample = primary.zones[zone].count
  const hasSeasonLinks = player || stats.rebounds > 0 || stats.tips > 0
  const reviewTips = actual.tips > 0 && actual.tips >= actual.rebounds
  const reviewTitle =
    opponent && zone === 0 && meetings.length >= 3 && reviewTips && actual.tips > meetings.length / 2
      ? 'Can ' + pk + ' take away ' + pp + '’s net-front tips?'
      : opponent && zone === 0 && meetings.length >= 3 && actual.rebounds > meetings.length / 2
      ? 'Can ' + pk + ' keep ' + pp + ' off rebounds in front?'
      : title
  const highlightRebounds = !opponent && stats.goals >= 5 && stats.reboundGoals >= stats.goals / 4
  const matchNote = meetings.length
    ? countText(actual.goals, 'goal') +
      ' on ' +
      countText(meetings.length, 'shot') +
      ' here across ' +
      countText(actual.games, 'game') +
      (meetings.length < 20 ? ' · Small sample' : '')
    : 'No head-to-head shots here.'
  return (
    <section className="scout-read" aria-label="Scouting takeaway">
      <div aria-live="polite">
        <h2>{reviewTitle}</h2>
        <p>
          {text}
          {highlightRebounds && (
            <>
              {' '}
              Rebounds produced{' '}
              <strong>
                {stats.reboundGoals} of {stats.goals} goals
              </strong>{' '}
              here.
            </>
          )}
        </p>
      </div>
      {opponent && (
        <div className="read-sample">
          <strong>
            {pp} vs {pk}
          </strong>{' '}
          {matchNote}
          {reviewTips ? (
            <button onClick={() => explore('h2h', 'tip')}>
              Review {actual.tips} {actual.tips === 1 ? 'tip or deflection' : 'tips or deflections'}{' '}
              <ArrowRight />
            </button>
          ) : (
            actual.rebounds > 0 && (
              <button onClick={() => explore('h2h', 'rebound')}>
                Review {countText(actual.rebounds, 'rebound')} <ArrowRight />
              </button>
            )
          )}
        </div>
      )}
      <div className="read-links">
        {sample > 0 && hasSeasonLinks && (
          <>
            {opponent && <span>{pp} all season</span>}
            {player && (
              <button onClick={() => explore(scope, 'all', player.name)}>
                {player.name} · {player.goals} of {stats.goals} {stats.goals === 1 ? 'goal' : 'goals'}{' '}
                <ArrowRight />
              </button>
            )}
            {stats.rebounds > 0 && (
              <button onClick={() => explore(scope, 'rebound')}>
                {countText(stats.rebounds, 'rebound')} <ArrowRight />
              </button>
            )}
            {stats.tips > 0 && (
              <button onClick={() => explore(scope, 'tip')}>
                {stats.tips.toLocaleString('en-US')}{' '}
                {stats.tips === 1 ? 'tip or deflection' : 'tips or deflections'} <ArrowRight />
              </button>
            )}
          </>
        )}
        {!opponent && team !== 'NHL' && (
          <a href="#/matchup">
            Compare with {side === 'PP' ? pk : pp} <ArrowRight />
          </a>
        )}
        {opponent && (
          <a href="#/scouting">
            <BookOpen /> Scouting report
          </a>
        )}
        {!opponent && team === 'NHL' && (
          <a href="#/matchup">
            Compare two teams <ArrowRight />
          </a>
        )}
      </div>
    </section>
  )
}
