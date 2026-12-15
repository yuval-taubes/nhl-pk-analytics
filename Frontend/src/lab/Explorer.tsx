import { useState, useMemo, useEffect } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Search,
  RotateCcw,
  SearchX,
  SlidersHorizontal,
  ChevronDown,
} from 'lucide-react'
import { ExternalLink, UserRound } from 'lucide-react'
import Rink from './Rink'
import Stills from './Stills'
import { calgary, pilot, useStills, type Still } from './tracking'
import { chance, countText, looks, matchesLook, type Evidence } from './evidence'
import { areaAt, areas, eventNames, number, percent, type Profile, type Shot } from './data'
type Highlights = Record<string, string>
const videos: Partial<Record<number, () => Promise<{ default: Highlights }>>> = {
  2025: () => import('./highlights.json'),
  2026: () => import('./highlights-2026.json'),
}
const patterns = { ...looks, linked: 'Linked shots' }
const perPage = 8
const clock = (s: number) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
const gameLabel = (s: Shot) => (s.home ? s.PK + ' @ ' + s.PP : s.PP + ' @ ' + s.PK)

function Result({ shot }: { shot: Shot }) {
  return <span className={'play-outcome result-' + shot.event}>{eventNames[shot.event]}</span>
}
function Sequence({
  shot: selected,
  clips,
  still,
  review,
  chain,
  showPlayer,
  source,
  index,
  total,
  move,
  league,
  showMatch,
}: {
  shot: Shot
  still?: Still
  clips?: Highlights
  review: boolean
  chain?: Shot[]
  showPlayer: (name: string) => void
  source: Profile
  index: number
  total: number
  move: (n: number) => void
  league: Profile
  showMatch: (shot: Shot) => void
}) {
  const [context, setContext] = useState<Shot>()
  const shot = context ?? selected
  const [spatial, setSpatial] = useState(review)
  const tracking = shot === selected && still
  const clip = clips?.[shot.id]
  const elapsed = chain ? chain[0].seconds - chain[chain.length - 1].seconds : 0
  const [step, setStep] = useState(1)
  const [previous, setPrevious] = useState(shot.id)
  if (previous !== shot.id) {
    setPrevious(shot.id)
    setStep(1)
  }
  const full = shot.previousLocated && shot.px < 25
  const detail = !shot.previousLocated
    ? 'Location unavailable'
    : full
    ? 'Outside zone'
    : areas[areaAt(shot.px, shot.py)]
  const same = shot.px === shot.x && shot.py === shot.y
  return (
    <section className="play-inspector" aria-label="Selected play">
      <div className="play-top">
        <div aria-live="polite">
          <h2>{shot.shooter}</h2>
          <p>
            {gameLabel(shot)} · P{shot.period} · {clock(shot.seconds)} left <span>· Game {shot.game}</span>
          </p>
        </div>
        <div className="play-pages">
          <button
            disabled={index === 0}
            className="ice-btn"
            aria-label="Previous play"
            title="Previous play (←)"
            onClick={() => move(index - 1)}
          >
            <ChevronLeft />
          </button>
          <span>
            {number(index + 1)} of {number(total)}
          </span>
          <button
            disabled={index + 1 >= total}
            className="ice-btn"
            aria-label="Next play"
            title="Next play (→)"
            onClick={() => move(index + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      {tracking && (
        <div className="ice-switch compact still-mode">
          <button aria-pressed={!spatial} onClick={() => setSpatial(false)}>Shot details</button>
          <button aria-pressed={spatial} onClick={() => setSpatial(true)}>Tactical stills</button>
        </div>
      )}
      {import.meta.env.DEV && tracking && spatial ? <Stills shot={shot} clip={tracking} /> : <>
      {chain && (
        <div className="chain">
          <strong>
            {chain.length} shots {elapsed ? 'in ' + countText(elapsed, 'second') : 'at the same clock time'}
          </strong>
          <div>
            {chain.map((p, i) => (
              <button key={p.id} aria-pressed={shot === p} onClick={() => setContext(p)}>
                <b>
                  {i ? '+' + (chain[0].seconds - p.seconds) + 's' : clock(p.seconds)} · {eventNames[p.event]}
                </b>
                <span>{p.shooter}</span>
              </button>
            ))}
          </div>
          <small>
            {shot === selected ? (
              'Choose a shot to inspect it · Possession unknown'
            ) : (
              <>
                Related shot · May fall outside your filters ·{' '}
                <button onClick={() => setContext(undefined)}>
                  Return to {selected.shooter} at {clock(selected.seconds)}
                </button>
              </>
            )}
          </small>
        </div>
      )}
      <div className={'play-stage' + (full ? ' full-rink' : '')}>
        <Rink
          primary={source}
          metric="xg"
          selectMetric={() => {}}
          focus={-1}
          onArea={() => {}}
          play={shot}
          step={step}
        />
        <div className="play-stats">
          <div>
            <Result shot={shot} />
            <small>{shot.PP} power play</small>
          </div>
          <div>
            <strong>{percent(shot.xg / 1e6)}</strong>
            <small>Scoring chance</small>
            <small className="zone-average">{percent(chance(league.zones[shot.area]))} NHL avg. here</small>
          </div>
          <div>
            <strong>{Math.hypot(89 - shot.x, shot.y).toFixed(1)} ft</strong>
            <small>To net</small>
          </div>
        </div>
      </div>
      <div className="play-events">
        <button disabled={!shot.previousLocated} aria-pressed={step === 0} onClick={() => setStep(0)}>
          <b>1</b>
          <span>
            {eventNames[shot.previous] ?? shot.previous} · {shot.delay}s earlier
          </span>
          <small>{detail}</small>
        </button>
        <button aria-pressed={step === 1} onClick={() => setStep(1)}>
          <b>2</b>
          <span>
            {shot.type} · {eventNames[shot.event]}
          </span>
          <small>
            {areas[shot.area]}
            {shot.rebound ? ' · Rebound' : ''}
          </small>
        </button>
      </div>
      </>}
      <div className="play-links">
        {import.meta.env.DEV && __TACTICAL__ && shot.event === 'GOAL' && shot.year >= 2023 && shot.year <= 2025 && (
          <a href={'#/replay?shot=' + shot.year + '-' + shot.id}>Check replay <ChevronRight size={15} /></a>
        )}
        {shot.shooter !== 'Unknown' && (
          <button onClick={() => showPlayer(shot.shooter)}>
            <UserRound size={16} />
            Player profile
          </button>
        )}
        {clip && (
          <a href={'https://www.nhl.com/video/' + clip} target="_blank" rel="noreferrer">
            NHL highlight <ExternalLink size={15} />
          </a>
        )}
        <a
          href={
            'https://www.nhl.com/scores/htmlreports/' +
            shot.year +
            (shot.year + 1) +
            '/PL' +
            String(shot.game).padStart(6, '0') +
            '.HTM'
          }
          target="_blank"
          rel="noreferrer"
        >
          Game log <ExternalLink size={15} />
        </a>
      </div>
      <div className="play-return">
        {tracking && spatial ? <p className="play-caption">Goal sample · NHL replay archive</p> : <p className="play-caption">
          {!shot.previousLocated ? (
            'Only the shot location is available.'
          ) : same ? (
            'Both events were recorded at the same spot.'
          ) : (
            <>{full ? 'Full rink · Attacking right. ' : ''}Only recorded positions are shown.</>
          )}
        </p>}
        <button onClick={() => showMatch(shot)}>
          {shot.PP} vs {shot.PK} · {areas[shot.area]} <ChevronRight size={16} />
        </button>
      </div>
    </section>
  )
}
export type Scope = 'pp' | 'pk' | 'h2h'
type Props = {
  windowGames?: number[]
  year: number
  chains: Map<number, Shot[]>
  showPlayer: (name: string) => void
  initial: { look: Evidence; shooter: string }
  league: Profile
  showMatch: (shot: Shot) => void
  source: Profile
  defense?: Profile
  scope: Scope
  setScope: (scope: Scope) => void
  zone: number
  setZone: (n: number) => void
  opponent?: string
  pp: string
}
export default function Explorer({
  year,
  windowGames,
  chains,
  showPlayer,
  source,
  defense,
  scope,
  setScope,
  zone,
  setZone,
  opponent,
  pp,
  initial,
  league,
  showMatch,
}: Props) {
  const [limited, setLimited] = useState(!!windowGames)
  const [query, setQuery] = useState(initial.shooter)
  const [look, setLook] = useState<keyof typeof patterns>(initial.look)
  const library = useStills(year, league.plays)
  // Lab remounts on season change. A missing video index must not block shot review.
  const [clips, setClips] = useState<Highlights>()
  useEffect(() => {
    let active = true
    videos[year]?.().then(({ default: links }) => {
      if (active) setClips(links)
    }).catch(() => { /* Optional video links; keep the shot list usable offline. */ })
    return () => { active = false }
  }, [year])
  const [outcome, setOutcome] = useState(pilot && year === 2025 && !initial.shooter && !windowGames ? 'stills' : '')
  const [focusGame, setFocusGame] = useState(calgary && year === 2025 && !initial.shooter && !windowGames)
  const review = outcome === 'stills'

  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const [previous, setPrevious] = useState({ source, defense, scope })
  if (previous.source !== source || previous.defense !== defense || previous.scope !== scope) {
    setPrevious({ source, defense, scope })
    setLimited(false)
    setIndex(0)
  }
  const [sort, setSort] = useState(focusGame ? 'clock' : 'recent')
  const plays = useMemo(() => {
    const match = searchText(query)
    const list = (scope === 'pk' && defense ? defense : source).plays.filter(
      (s) =>
        (!limited || !windowGames || windowGames.includes(s.game)) &&
        (zone < 0 || s.area === zone) &&
        (look === 'linked' ? chains.has(s.id) : matchesLook(s, look)) &&
        (!focusGame || s.game === 20585) &&
        (review ? !!library?.[s.id] : outcome === 'video' ? !!clips?.[s.id] : !outcome || s.event === outcome) &&
        (!opponent || scope !== 'h2h' || s.PK === opponent) &&
        (!match || (query === initial.shooter ? s.shooter === query : searchText(s.shooter).includes(match)))
    )
    if (sort === 'danger') list.sort((a, b) => b.xg - a.xg)
    if (sort === 'clock') list.sort((a, b) => b.game - a.game || a.period - b.period || b.seconds - a.seconds || a.id - b.id)
    return list
  }, [
    query,
    zone,
    outcome,
    library,
    clips,
    review,
    focusGame,
    scope,
    opponent,
    sort,
    source,
    defense,
    look,
    initial.shooter,
    chains,
    limited,
    windowGames,
  ])
  const totals = useMemo(
    () => ({
      goals: plays.filter((p) => p.event === 'GOAL').length,
      games: new Set(plays.map((p) => p.game)).size,
    }),
    [plays]
  )

  const page = Math.floor(index / perPage)
  const visible = plays.slice(page * perPage, (page + 1) * perPage)
  const shot = plays[index]
  const reset = () => {
    setLimited(false)
    setIndex(0)
    setQuery('')
    setLook('all')
    setOutcome('')
    setFocusGame(false)
    setZone(-1)
    setSort('recent')
  }
  useEffect(() => {
    function navigate(e: KeyboardEvent) {
      if (
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        document.querySelector('dialog[open]') ||
        (e.target instanceof Element && e.target.closest('input,select,textarea,summary'))
      )
        return
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      const delta = e.key === 'ArrowLeft' ? -1 : 1
      setIndex((i) => Math.max(0, Math.min(i + delta, plays.length - 1)))
    }
    window.addEventListener('keydown', navigate)
    return () => window.removeEventListener('keydown', navigate)
  }, [plays.length])
  function selectPlay(i: number) {
    setIndex(i)
    if (window.matchMedia('(max-width: 920px)').matches)
      document.querySelector('.play-inspector')?.scrollIntoView({ block: 'start' })
  }
  return (
    <>
      {focusGame && (
        <div className="period-filter">
          EDM vs CGY · Dec 23, 2025
          <button onClick={() => {setFocusGame(false);setIndex(0);setSort('recent')}}>Show full season</button>
        </div>
      )}
      {limited && windowGames && (
        <div className="period-filter">
          Trends · {windowGames.length} selected games{' '}
          <button
            onClick={() => {
              setIndex(0)
              setLimited(false)
            }}
          >
            Show full season
          </button>
        </div>
      )}
      <button
        className="filter-toggle"
        aria-controls="play-filters"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <SlidersHorizontal size={16} />
        <span>Filters</span>
        <small>
          {[
            opponent
              ? scope === 'h2h'
                ? 'Head-to-head'
                : scope === 'pp'
                ? pp + ' PP'
                : opponent + ' PK'
              : '',
            zone < 0 ? 'All areas' : areas[zone],
            review ? 'Tactical stills' : outcome === 'video' ? 'Goals with video' : eventNames[outcome],
            look !== 'all' ? patterns[look] : '',
            query,
            sort === 'danger' ? 'Highest xG' : '',
          ]
            .filter(Boolean)
            .join(' · ')}
        </small>
        <ChevronDown size={16} />
      </button>
      <div id="play-filters" className={'play-filters' + (open ? ' open' : '')}>
        <label className="play-search">
          <Search size={19} />
          <input
            type="search"
            aria-label="Search shooter"
            placeholder="Search shooter"
            value={query}
            onChange={(e) => {
              setIndex(0)
              setQuery(e.target.value)
            }}
          />
        </label>
        {opponent && (
          <select
            aria-label="Game scope"
            value={scope}
            onChange={(e) => {
              setIndex(0)
              setScope(e.target.value as Scope)
            }}
          >
            <option value="pp">{pp} PP vs all</option>
            <option value="pk">{opponent} PK vs all</option>
            <option value="h2h">
              {pp} PP vs {opponent} PK only
            </option>
          </select>
        )}
        <select
          aria-label="Area"
          value={zone}
          onChange={(e) => {
            setIndex(0)
            setZone(+e.target.value)
          }}
        >
          <option value="-1">All areas</option>
          {areas.map((n, i) => (
            <option key={n} value={i}>
              {n}
            </option>
          ))}
        </select>
        <select
          aria-label="Outcome"
          value={outcome}
          onChange={(e) => {
            setIndex(0)
            setOutcome(e.target.value)
          }}
        >
          <option value="">All results</option>
          <option value="GOAL">Goals</option>
          {clips && <option value="video">Goals with video</option>}
          {(review || (library && Object.keys(library).length > 0)) && <option value="stills">EDM stills</option>}
          <option value="SHOT">Saves</option>
          <option value="MISS">Misses</option>
        </select>

        <select
          aria-label="Shot pattern"
          value={look}
          onChange={(e) => {
            setIndex(0)
            setLook(e.target.value as keyof typeof patterns)
          }}
        >
          {Object.entries(patterns).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="Order plays"
          value={sort}
          onChange={(e) => {
            setIndex(0)
            setSort(e.target.value)
          }}
        >
          <option value="recent">Game ID ↓</option>
          {focusGame && <option value="clock">Game order</option>}
          <option value="danger">Highest xG first</option>
        </select>
        <button className="play-clear" onClick={reset}>
          <RotateCcw size={17} />
          Clear filters
        </button>
      </div>
      {review && !library ? <p role="status">Loading Edmonton stills…</p> : shot ? (
        <div className="play-workspace">
          <section className="play-list" aria-label="Matching plays">
            <div className="play-top">
              <div>
                <h2>
                  {number(plays.length)} {plays.length === 1 ? 'play' : 'plays'}
                </h2>
                <small className="play-totals">
                  {countText(totals.goals, 'goal')} · {countText(totals.games, 'game')}
                  {plays.length < 20 ? ' · Small sample' : ''}
                </small>
              </div>
              <div className="play-pages">
                <button
                  className="ice-btn"
                  disabled={!page}
                  aria-label="Previous page"
                  onClick={() => setIndex((page - 1) * perPage)}
                >
                  <ChevronLeft />
                </button>
                <button
                  className="ice-btn"
                  disabled={(page + 1) * perPage >= plays.length}
                  aria-label="Next page"
                  onClick={() => setIndex((page + 1) * perPage)}
                >
                  <ChevronRight />
                </button>
              </div>
            </div>
            <div className="play-line play-labels">
              <span>Shooter</span>
              <span>Game clock</span>
              <span>Result</span>
              <span title="Estimated scoring chance">Chance</span>
            </div>
            {visible.map((p, i) => (
              <button
                key={p.id}
                className="play-line"
                aria-pressed={p === shot}
                onClick={() => selectPlay(page * perPage + i)}
              >
                <span className="play-person">
                  <strong>{p.shooter}</strong>
                  <small>{gameLabel(p)}</small>
                </span>
                <span>
                  P{p.period} · {clock(p.seconds)}
                </span>
                <Result shot={p} />
                <span className="play-value">
                  {percent(p.xg / 1e6)}
                  <i>
                    <b style={{ width: p.xg / 10000 + '%' }} />
                  </i>
                </span>
              </button>
            ))}
          </section>
          <Sequence
            key={shot.id + ':' + review}
            clips={clips}
            still={library?.[shot.id]}
            review={review}
            chain={chains.get(shot.id)}
            showPlayer={showPlayer}
            shot={shot}
            source={source}
            index={index}
            total={plays.length}
            move={setIndex}
            league={league}
            showMatch={showMatch}
          />
        </div>
      ) : (
        <section className="play-empty" role="status">
          <SearchX size={34} />
          <h2>{review && !Object.keys(library ?? {}).length ? 'Local stills unavailable' : 'No matching plays'}</h2>
          <p>
            {review ? 'EDM stills cover selected 2025–26 goals only. Clear filters to see all attempts.' : scope === 'h2h'
              ? 'Try all areas or select a team against all opponents.'
              : 'Try a different shooter, area or result.'}
          </p>
          <button
            className="ice-btn"
            onClick={() => {
              reset()
              if (scope === 'h2h') setScope('pp')
            }}
          >
            {scope === 'h2h' ? 'Show all ' + pp + ' power plays' : 'Show all plays'}
          </button>
        </section>
      )}
    </>
  )
}
function searchText(s: string) {
  return s.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()
}
