import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import {
  ChartColumnIncreasing,
  ChevronDown,
  CircleHelp,
  UsersRound,
  SlidersHorizontal,
  TrendingUp,
  Play,
  X,
} from 'lucide-react'
import Lab from './Lab'
import wordmark from './pk-lab.webp?inline'
import { MatchupContext, type Pair } from './pair'
import { views, seasons, seasonLabel, type View } from './data'
import { version } from '../../package.json'

const Reports = lazy(() => import('../App'))
const reviewEnabled = import.meta.env.DEV && __TACTICAL__
const Replay = lazy(() => import('./replay/Replay'))
const routes = {
  map: '#/',
  matchup: '#/matchup',
  trends: '#/trends',
  players: '#/players',
  plays: '#/plays',
  scenario: '#/scenario',
}
const more = [
  ['Scouting reports', 'scouting'],
  ['Overview', 'overview'],
  ['Models', 'models'],
  ['About', 'about'],
  ['Data honesty', 'data-honesty'],
]
function readRoute(): View | 'replay' | 'practice' | undefined {
  const hash = window.location.hash
  if (reviewEnabled && hash.split('?')[0] === '#/replay') return 'replay'
  if (hash === '#/practice') return 'practice'
  if (!hash || hash === '#/map') return 'map'
  return (Object.keys(routes) as View[]).find((k) => routes[k] === hash)
}
function Sticks() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="m4 2 14 18q6 0 4-3l-5 1M20 2 6 20q-6 0-4-3l5 1" />
    </svg>
  )
}
const icons = {
  map: ChartColumnIncreasing,
  matchup: Sticks,
  plays: Play,
  trends: TrendingUp,
  players: UsersRound,
  scenario: SlidersHorizontal,
}
export default function Shell() {
  const [side, setSide] = useState<'PP' | 'PK'>('PP')
  const [year, setYear] = useState(2025)
  const [route, setRoute] = useState(readRoute)
  const [pair, change] = useState<Pair | undefined>(() =>
    import.meta.env.DEV && location.hash === '#/plays' && new URLSearchParams(location.search).get('review') === 'edm'
      ? { pp: 'EDM', pk: 'CGY' }
      : undefined
  )
  const menu = useRef<HTMLDetailsElement>(null),
    help = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const close = () => {
      if (menu.current) menu.current.open = false
    }
    const change = () => {
      setRoute(readRoute())
      if (location.hash.startsWith('#/')) window.scrollTo({ top: 0, behavior: 'instant' })
      close()
    }
    const outside = (e: PointerEvent) => {
      if (!menu.current?.contains(e.target as Node)) close()
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('hashchange', change)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('hashchange', change)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [])
  return (
    <>
      <header className="lab-head">
        <div className="lab-inner">
          <a className="lab-word" href="#/" aria-label="PK Lab home">
            <img src={wordmark} alt="PK Lab" width="540" height="180" />
          </a>
          <nav aria-label="Primary navigation">
            {(Object.keys(routes) as View[]).map((key) => {
              const Icon = icons[key]
              return (
                <a
                  key={key}
                  aria-label={views[key]}
                  aria-current={route === key ? 'page' : undefined}
                  href={routes[key]}
                >
                  <Icon size={22} />
                  <span className="nav-full">{views[key]}</span>
                  <span className="nav-short">
                    {key === 'map' ? 'Map' : key === 'plays' ? 'Plays' : views[key]}
                  </span>
                </a>
              )
            })}
          </nav>
          {route && route !== 'replay' && route !== 'practice' && (
            <select
              aria-label="Season"
              className="lab-year"
              value={year}
              onChange={(e) => setYear(+e.target.value)}
            >
              {seasons.map((y) => (
                <option key={y} value={y}>
                  {seasonLabel(y)}
                  {y === 2026 ? ' *' : ''}
                </option>
              ))}
            </select>
          )}
          <details ref={menu}>
            <summary>
              More <ChevronDown size={18} />
            </summary>
            <div>
              <small className="lab-release">PK Lab v{version}</small>
              <a href="#/practice">Practice replay</a>
              {reviewEnabled && <a href="#/replay">Tactical replay</a>}
              {more.map(([label, path]) => (
                <a
                  key={path}
                  href={'#/' + path}
                  onClick={() => {
                    menu.current!.open = false
                  }}
                >
                  {label}
                </a>
              ))}
            </div>
          </details>
          <button aria-label="How to read the rink" onClick={() => help.current?.showModal()}>
            <CircleHelp />
          </button>
        </div>
      </header>
      <dialog ref={help} className="ice-help" aria-labelledby="ice-guide">
        <button className="ice-btn" aria-label="Close" onClick={() => help.current?.close()}>
          <X size={18} />
        </button>
        <h2 id="ice-guide">Reading the rink</h2>
        <p>
          Each location covers roughly 5 × 4 feet. Select a column or zone to inspect it. Drag to rotate, or
          use 2D for a clear overhead view.
        </p>
        <p>
          <b>Shot volume</b> counts goals, saves and misses. <b>Expected goals (xG)</b> adds MoneyPuck’s
          estimated scoring probabilities. A shot with 0.20 xG represents a 20% estimated chance.
        </p>
        <p>
          Height and color show the share of the selected total in each location. Height uses a square root
          scale to keep smaller peaks visible. Red begins at 5.5%. The side panel gives exact area shares.
        </p>
        <p>
          <b>Play explorer</b> lists each shot’s xG as an estimated scoring chance. Use the arrow keys to move
          between plays. Select 1 to isolate the preceding event and 2 to see both locations. The dotted line
          cannot tell us how the puck moved.
        </p>
        <p>
          <b>Players</b> compares season shot locations across all teams a shooter played for. Percentiles
          compare shooters with at least 20 attempts. <b>What if</b> changes the mix of attempts using
          historical scoring chances.
        </p>
        <p>
          <b>Linked shots</b> are consecutive attempts connected by a recorded rebound within three seconds.
          We don’t know who controlled the puck between events. Official NHL highlights open online where
          available.
        </p>
        <p>
          <b>Trends</b> uses actual game dates, including games without attempts. An asterisk on the season
          means partial coverage. The forecast uses official NHL power plays at all strengths. The shot maps
          use 5 on 4 only.
        </p>
        <p>
          <b>Matchup</b> compares two season profiles. The shared value is the smaller share in each bin. This
          describes overlap and cannot predict the outcome of a play.
        </p>
        <p>
          <b>Rebounds</b> use MoneyPuck’s rebound flag. <b>Tips and deflections</b> use shot type. A shot can
          be both. Each link opens the matching attempts, including misses and saves. A small sample means
          fewer than 20 attempts.
        </p>
        <p>
          <b>Net front</b> covers the 20-foot strip centered on the goal from the goal line to 14 feet out.
          The high slot covers the remaining central 28-foot strip out to 34 feet. Flanks sit on either side,
          with the point farther out. Left and right are viewed facing the goal.
        </p>
        <p>
          MoneyPuck · Selected regular season · 5-on-4 offensive-zone attempts with both goalies in. Excludes
          blocks and off-rink coordinates. Rebounds are included. Historical reports under More use separate
          samples.
        </p>
      </dialog>
      <MatchupContext.Provider value={{ pair, change }}>
        {route === 'replay' || route === 'practice' ? (
          <Suspense fallback={<p>Opening replay…</p>}><Replay practiceMode={route==='practice'}/></Suspense>
        ) : route ? (
          <Lab side={side} setSide={setSide} key={year} view={route} year={year} />
        ) : (
          <Suspense fallback={<p>Loading reports…</p>}>
            <Reports />
          </Suspense>
        )}
      </MatchupContext.Provider>
    </>
  )
}
