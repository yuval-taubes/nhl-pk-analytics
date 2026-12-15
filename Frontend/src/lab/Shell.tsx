import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ChevronDown, CircleHelp, Play, X } from 'lucide-react'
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
  replay: reviewEnabled ? '#/replay' : '#/practice',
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
  if (hash.split('?')[0] === '#/replay') return 'replay'
  if (hash === '#/practice') return 'practice'
  if (!hash || hash === '#/map') return 'map'
  return navigation.find((key) => routes[key] === hash)
}
const navigation = Object.keys(routes) as (keyof typeof routes)[]
export default function Shell() {
  const [side, setSide] = useState<'PP' | 'PK'>('PP')
  const [year, setYear] = useState(2025)
  const [route, setRoute] = useState(readRoute)
  const inReplay = route === 'replay' || route === 'practice'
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
            {navigation.map((key) => {
              const replay = key === 'replay'
              const label = replay ? 'Replay' : views[key]
              return (
                <a key={key} className={replay ? 'lab-replay' : undefined}
                  aria-label={label} aria-current={(replay ? inReplay : route === key) ? 'page' : undefined}
                  href={routes[key]}>
                  {replay && <Play aria-hidden size={20} />}
                  <span className="nav-full">{label}</span>
                  <span className="nav-short">{key === 'map' ? 'Map' : key === 'plays' ? 'Plays' : label}</span>
                </a>
              )
            })}
          </nav>
          {route && !inReplay && (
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
              {reviewEnabled && <a href="#/practice">Practice replay</a>}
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
          <button aria-label={inReplay ? 'How to read a replay' : 'How to read the rink'} onClick={() => help.current?.showModal()}>
            <CircleHelp />
          </button>
        </div>
      </header>
      <dialog ref={help} className="ice-help" aria-labelledby="ice-guide">
        <button className="ice-btn" aria-label="Close" onClick={() => help.current?.close()}>
          <X size={18} />
        </button>
        {inReplay ? <>
          <h2 id="ice-guide">Reading a replay</h2>
          <p><b>Start</b> rewinds the play. Drag the timeline or step one frame at a time. Zero is estimated release on analysis clips, or the last available frame on playback-only clips.</p>
          <p>With focus outside controls, press Space to play or pause, ← / → to step 0.1 s, or Shift + ← / → for one second.</p>
          <p><b>Yellow</b> shows likely control. Blue stripes mark travel through open ice. Grey means control is unclear. A quick touch may be missed.</p>
          <p><b>Lanes</b> measures how close defenders are to a straight line between two attackers. It can’t confirm a pass or account for stick reach.</p>
          <p>{route === 'practice' ? 'Choose Compare routes to see how one defender changes the gap on the same fictional play.' : 'Use [ and ] to change goals. Save moment keeps one frame per goal in this browser. Partial clips stop early. Compare plays works for all clips, but only analysis clips enter team statistics. Goals alone can’t tell us how often a defence works.'}</p>
        </> : <>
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
        </>}
      </dialog>
      <MatchupContext.Provider value={{ pair, change }}>
        {route === 'replay' && !reviewEnabled ? (
          <main className="ice-lab">
            <div className="ice-title"><h1>Tactical replay</h1></div>
            <p>This goal needs the private NHL library. Open the link in PK Lab with local tracking enabled.</p>
            <a className="ice-btn" href="#/practice">Try a fictional practice replay</a>
          </main>
        ) : inReplay ? (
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
