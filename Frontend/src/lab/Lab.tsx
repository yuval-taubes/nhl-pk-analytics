import { lazy, Suspense, useContext, useEffect, useState } from 'react'
import { MatchupContext } from './pair'
import Read from './Read'
import { countText, type Evidence } from './evidence'
import { ArrowRight, ArrowRightLeft } from 'lucide-react'
import {
  areas,
  loadPlays,
  loadSchedule,
  seasonLabel,
  number,
  percent,
  share,
  views,
  xgText,
  type Dataset,
  type Side,
  type Metric,
  type Profile,
  type View,
} from './data'
import Forecast from './Forecast'
import Trends from './Trends'
import type { History } from './history'
import Players from './Players'
import Scenario from './Scenario'
import Rink from './Rink'
import type { Scope } from './Explorer'

// Keep both seasons of highlight links off the map's startup path.
const Explorer = lazy(() => import('./Explorer'))

function Team({
  label,
  teams,
  value,
  change,
  league = false,
}: {
  label: string
  teams: string[]
  value: string
  change: (code: string) => void
  league?: boolean
}) {
  return (
    <select aria-label={label} value={value} onChange={(e) => change(e.target.value)}>
      {league && <option>NHL</option>}
      {teams.map((t) => (
        <option key={t}>{t}</option>
      ))}
    </select>
  )
}
function Breakdown({
  primary,
  opponent,
  league,
  zone,
  setZone,
  metric,
  pp,
  pk,
  side,
  scenario,
  explore,
}: {
  primary: Profile
  opponent?: Profile
  league: Profile
  zone: number
  setZone: (n: number) => void
  metric: Metric
  pp: string
  pk: string
  side: Side
  scenario: () => void
  explore: (scope: Scope) => void
}) {
  const stats = primary.zones[zone],
    other = opponent?.zones[zone]
  const pct = (p: Profile, i: number, m: Metric = metric) => share(p.zones[i], p.total, m)
  const order = areas.map((_, i) => i).sort((a, b) => pct(primary, b) - pct(primary, a))
  const unit = metric === 'xg' ? 'expected goals' : 'attempts'
  const baseline = pct(league, zone)
  const meetings = opponent ? primary.plays.filter((p) => p.PK === pk && p.area === zone).length : 0
  return (
    <section className="ice-inspector">
      <h2>{metric === 'xg' ? 'Share of expected goals' : 'Share of shots'}</h2>
      {(opponent || primary !== league) && (
        <div className="ice-pair">
          {opponent ? (
            <>
              <span>{pp} PP</span>
              <span>{pk} PK</span>
            </>
          ) : (
            <span>
              {side === 'PP' ? pp : pk} {side}
            </span>
          )}
          <em>League average</em>
        </div>
      )}
      <div className="ice-zones">
        {order.map((i) => (
          <button key={i} aria-pressed={i === zone} onClick={() => setZone(i)}>
            <span className="ice-radio" />
            <span>{areas[i]}</span>
            <span className="ice-bars">
              {(opponent ? [primary, opponent] : [primary]).map((p, j) => (
                <span key={j}>
                  <i>
                    <b style={{ width: pct(p, i) * 100 + '%' }} />
                    {primary !== league && (
                      <u
                        style={{ left: pct(league, i) * 100 + '%' }}
                        title={'League average · ' + percent(pct(league, i))}
                      />
                    )}
                  </i>
                  <strong>{percent(pct(p, i))}</strong>
                </span>
              ))}
            </span>
          </button>
        ))}
      </div>
      <div className="ice-info" aria-live="polite">
        <h2>{areas[zone]}</h2>
        {opponent && other ? (
          <>
            <p>
              <strong>{pp}</strong> scored {countText(stats.goals, 'goal')} on{' '}
              {countText(stats.count, 'shot')} here. <strong>{pk}</strong> allowed{' '}
              {countText(other.goals, 'goal')} on {countText(other.count, 'shot')} here.
            </p>
            <p className="ice-benchmark">
              Season totals against all opponents
              {Math.min(stats.count, other.count) < 20 ? ' · Small sample' : ''}
            </p>
          </>
        ) : (
          <>
            <p>
              {percent(pct(primary, zone, 'count'))} of shots{side === 'PK' ? ' allowed' : ''} account for{' '}
              {percent(pct(primary, zone, 'xg'))} of expected goals.
            </p>
            {primary !== league && (
              <p className="ice-benchmark">
                League average · {percent(baseline)} of {unit} here
                {stats.count < 20 ? ' · Small sample' : ''}
              </p>
            )}
            <dl>
              {[
                ['Attempts', number(stats.count)],
                [side === 'PK' ? 'Goals allowed' : 'Goals', number(stats.goals)],
                ['Expected goals', xgText(stats.xg)],
              ].map(([key, v]) => (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </div>
      <div className="ice-actions">
        {opponent ? (
          <div className="ice-two">
            <button className="ice-cta" onClick={() => explore('pp')}>
              {pp} PP plays <ArrowRight />
            </button>
            <button className="ice-cta" onClick={() => explore('pk')}>
              {pk} PK plays <ArrowRight />
            </button>
          </div>
        ) : (
          <button className="ice-cta" onClick={() => explore(side === 'PP' ? 'pp' : 'pk')}>
            Explore plays <ArrowRight />
          </button>
        )}
        {opponent && (
          <button className="ice-direct" onClick={() => explore('h2h')}>
            Head-to-head · {meetings} {meetings === 1 ? 'play' : 'plays'} here <ArrowRight size={16} />
          </button>
        )}
        {opponent && (
          <button className="ice-direct" onClick={scenario}>
            What if {pk} allowed fewer here? <ArrowRight size={16} />
          </button>
        )}
        <a href="https://moneypuck.com/data.htm" target="_blank" rel="noreferrer">
          MoneyPuck data
        </a>
      </div>
    </section>
  )
}

type SideControl = { side: Side; setSide: (side: Side) => void }
function Workspace({
  data,
  view,
  history,
  side,
  setSide,
}: { data: Dataset; view: View; history: History } & SideControl) {
  const [windowGames, setWindowGames] = useState<number[]>()
  const [mode, setMode] = useState<'map' | 'forecast'>('map')
  const last = history.games.filter((g) => g.year === data.year).at(-1)!
  const partial = data.year === 2026
  const { pair, change } = useContext(MatchupContext)
  const pp = pair && data.PP.has(pair.pp) ? pair.pp : 'WPG'
  const pk = pair && data.PK.has(pair.pk) && pair.pk !== pp ? pair.pk : pp === 'VGK' ? 'WPG' : 'VGK'
  const [player, setPlayer] = useState('')
  const [rival, setRival] = useState('')

  const [leagueSelected, setLeagueSelected] = useState(!pair)
  const team = leagueSelected && view !== 'trends' ? 'NHL' : side === 'PP' ? pp : pk
  const [seed, setSeed] = useState<{ look: Evidence; shooter: string }>({ look: 'all', shooter: '' })
  const [fromMatch, setFromMatch] = useState(view === 'matchup')
  const [scope, setScope] = useState<Scope>('pp')
  const [zone, setZone] = useState(-1)
  const [metric, setMetric] = useState<Metric>('xg')
  const match = view === 'matchup',
    paired = match || (view === 'plays' && fromMatch)
  useEffect(() => {
    if (match && !pair) change({ pp, pk })
  }, [match, pair, change, pp, pk])
  // Remember the source of an explorer visit, including browser back and forward.
  if (view !== 'plays' && fromMatch !== match) setFromMatch(match)
  const [lastView, setLastView] = useState(view)
  if (lastView !== view) {
    setLastView(view)
    if (view !== 'plays') {
      setSeed({ look: 'all', shooter: '' })
      setWindowGames(undefined)
    }
    if (view === 'matchup') setMode('map')
  }
  const main = paired ? data.PP.get(pp)! : data[side].get(team) ?? data.league
  const other = paired ? data.PK.get(pk)! : undefined
  function choose(t: string, s: Side) {
    setLeagueSelected(false)
    change(s === 'PP' ? { pp: t, pk: t === pk ? pp : pk } : { pp: t === pp ? pk : pp, pk: t })
  }
  function explore(next: Scope, look: Evidence = 'all', shooter = '') {
    setSeed({ look, shooter })
    setZone(activeZone)
    if (match) {
      setScope(next)
      const s = next === 'pk' ? 'PK' : 'PP'
      setSide(s)
      setLeagueSelected(false)
    }
    window.location.hash = '/plays'
  }
  const activeZone = zone === -1 ? 0 : zone
  if (view === 'players')
    return (
      <Players
        league={data.league}
        team={pp}
        player={player}
        setPlayer={setPlayer}
        rival={rival}
        setRival={setRival}
        explore={(name, area, look) => {
          setSeed({ look, shooter: name })
          setZone(area)
          setFromMatch(false)
          setLeagueSelected(true)
          setSide('PP')
          window.location.hash = '/plays'
        }}
      />
    )
  return (
    <main className={'ice-lab lab-' + view}>
      <div className="ice-title">
        <div>
          <h1>{views[view]}</h1>
          <div className="ice-sub">
            {seasonLabel(data.year)} {partial ? 'through ' + last.date : 'regular season'} <i>/</i>{' '}
            {match && mode === 'forecast' ? 'All power plays' : '5 on 4'}{' '}
            {view !== 'plays' && view !== 'trends' && !(match && mode === 'forecast') && (
              <>
                <i>/</i>{' '}
                {other
                  ? number(main.total.count) + ' PP · ' + number(other.total.count) + ' PK attempts'
                  : number(main.total.count) + ' attempts'}
              </>
            )}
          </div>
        </div>
        {paired ? (
          <div className="ice-controls">
            <label>
              PP <Team label="PP team" teams={data.teams} value={pp} change={(t) => choose(t, 'PP')} />
            </label>
            <button className="ice-btn" aria-label="Swap teams" onClick={() => choose(pk, 'PP')}>
              <ArrowRightLeft size={18} />
            </button>
            <label>
              PK <Team label="PK team" teams={data.teams} value={pk} change={(t) => choose(t, 'PK')} />
            </label>
            {view === 'plays' && (
              <button
                className="ice-btn"
                onClick={() => {
                  setLeagueSelected(false)
                  setSide(scope === 'pk' ? 'PK' : 'PP')
                  setFromMatch(false)
                }}
              >
                Single team
              </button>
            )}
          </div>
        ) : (
          <div className="ice-controls">
            <Team
              label="Team"
              teams={data.teams}
              value={team}
              league={view !== 'trends'}
              change={(t) => {
                setLeagueSelected(t === 'NHL')
                if (t !== 'NHL') choose(t, side)
                setFromMatch(false)
              }}
            />
            <div className="ice-switch">
              {(['PP', 'PK'] as const).map((s) => (
                <button
                  key={s}
                  aria-pressed={s === side}
                  onClick={() => {
                    setSide(s)
                    setScope(s === 'PK' ? 'pk' : 'pp')
                    if (team !== 'NHL') choose(team, s)
                    setFromMatch(false)
                  }}
                >
                  {s === 'PP' ? 'Power play' : 'Penalty kill'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {match && (
        <div className="match-nav">
          <div className="ice-switch">
            <button aria-pressed={mode === 'map'} onClick={() => setMode('map')}>
              Danger overlap
            </button>
            <button aria-pressed={mode === 'forecast'} onClick={() => setMode('forecast')}>
              Forecast & results
            </button>
          </div>
          <span>{mode === 'forecast' ? 'All power-play strengths · NHL' : '5 on 4 · MoneyPuck'}</span>
        </div>
      )}
      {view === 'trends' ? (
        <Trends
          key={data.year + team + side}
          history={history}
          data={data}
          side={side}
          team={team}
          explore={(ids) => {
            setLeagueSelected(false)
            setWindowGames(ids)
            setFromMatch(false)
            setZone(-1)
            setSeed({ look: 'all', shooter: '' })
            window.location.hash = '/plays'
          }}
        />
      ) : match && mode === 'forecast' ? (
        <Forecast data={data} key={pp + pk} pp={pp} pk={pk} history={history} year={data.year} />
      ) : view === 'scenario' ? (
        <Scenario
          source={main}
          league={data.league}
          zone={activeZone}
          team={team}
          side={side}
          setZone={setZone}
          explore={() => explore(side === 'PP' ? 'pp' : 'pk')}
        />
      ) : view === 'plays' ? (
        <Suspense fallback={<p role="status">Opening Play Explorer…</p>}>
          <Explorer
            windowGames={windowGames}
            year={data.year}
            chains={data.chains}
            showPlayer={(name) => {
              setPlayer(name)
              window.location.hash = '/players'
            }}
            initial={seed}
            league={data.league}
            showMatch={(shot) => {
              change({ pp: shot.PP, pk: shot.PK })
              setLeagueSelected(false)
              if (paired) setSide(scope === 'pk' ? 'PK' : 'PP')
              setZone(shot.area)
              setScope('h2h')
              window.location.hash = '/matchup'
            }}
            source={main}
            defense={other}
            scope={paired ? scope : 'pp'}
            setScope={setScope}
            zone={zone}
            setZone={setZone}
            opponent={paired ? pk : undefined}
            pp={pp}
          />
        </Suspense>
      ) : (
        <div className="ice-workspace">
          <div className="scout-column">
            <Read
              primary={main}
              league={data.league}
              opponent={other}
              team={team}
              side={side}
              zone={activeZone}
              pp={pp}
              pk={pk}
              metric={metric}
              explore={explore}
            />
            <Rink
              primary={main}
              opponent={other}
              metric={metric}
              selectMetric={setMetric}
              onArea={setZone}
              focus={zone}
            />
          </div>
          <Breakdown
            primary={main}
            opponent={other}
            league={data.league}
            zone={activeZone}
            setZone={setZone}
            metric={metric}
            pp={match ? pp : team}
            pk={match ? pk : team}
            side={side}
            scenario={() => {
              setLeagueSelected(false)
              setSide('PK')
              setZone(activeZone)
              window.location.hash = '/scenario'
            }}
            explore={explore}
          />
        </div>
      )}
      {match && mode === 'map' && (
        <p className="ice-note">
          Taller peaks show where the power play creates chances and the penalty kill allows them across the
          season.
        </p>
      )}
      <footer className="lab-credit">
        <a href="https://moneypuck.com/data.htm" target="_blank" rel="noreferrer">
          MoneyPuck.com
        </a>{' '}
        · NHL game statistics {partial ? ' · Partial season through ' + last.date : ''}
        {data.year === 2021 ? ' · Shot data missing for game 21028' : ''}
      </footer>
    </main>
  )
}
export default function Lab({ view, year, ...control }: { view: View; year: number } & SideControl) {
  const [loaded, setLoaded] = useState<[Dataset, History]>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    void Promise.all([loadPlays(year), loadSchedule()])
      .then(setLoaded)
      .catch(() => setFailed(true))
  }, [year])
  if (failed)
    return (
      <div className="ice-lab" role="alert">
        Shot data unavailable.{' '}
        <button className="ice-btn" onClick={() => location.reload()}>
          Reload
        </button>
      </div>
    )
  return loaded ? (
    <Workspace {...control} data={loaded[0]} history={loaded[1]} view={view} />
  ) : (
    <div className="ice-lab" role="status">
      Loading shots…
    </div>
  )
}
