import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { Bookmark as Flag, ChevronLeft, ChevronRight, ExternalLink, Pause, Play, SlidersHorizontal, StepBack, StepForward } from 'lucide-react'
import Board from './Board'
import type { Run } from './playback'
import Panel from './Panel'
import GoalPicker from './GoalPicker'
import { useMoments } from './useMoments'
import Timing from './Timing'
import Compare, { PracticePair } from './Compare'
import { read, useClip } from './useClip'
import { type Entry, type WatchSummary, type WatchClip, measure, reviewMoments, type Summary, type Clip } from './geometry'
import PuckTrack from './PuckTrack'
import { timeline, transitRead } from './timeline'
import { reaction, reactionWindows } from './reaction'
import ReactionPanel from './ReactionPanel'
import { practice } from './practice'
import { seasonLabel } from '../data'
import './replay.css'


function Screen({clip:c,autoplay,bookmark}:{clip:Clip|WatchClip;autoplay:boolean;bookmark?:Bookmark}) {
  const scorer=c.players.findIndex(p=>p.id===c.scorer)
  const end=c.length+(c.finish?.length??0)
  const [session,setSession]=useState<Run|null>(()=>
    autoplay && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? {from:0,until:end,review:false} : null)
  const [at,setFrame]=useState(()=>Math.min(end,bookmark?.frame??(c.practice?37:session?0:Math.max(0,c.length-20))))
  const run=session && at<session.until ? session : null
  const running=run!==null
  const [speed,setSpeed]=useState(1)
  const rate=run?.review ? .25 : speed
  const [tab,setTab]=useState(c.practice?1:0)
  const stage=useRef<HTMLElement>(null)
  const side=useRef<HTMLDivElement>(null)
  const playback=useMemo(()=>c.finish?.length ? {...c,spots:c.spots.concat(c.finish)} : c,[c])
  const post=at>c.length
  const track=useMemo(()=>timeline(c),[c])
  const {runs}=track
  const windows=useMemo(()=>reactionWindows(c,runs),[c,runs])
  const [windowIndex,setWindowIndex]=useState(0)
  const interval=windows[windowIndex]
  const current=track.frames[at]
  const handler=current.kind==='control'?current.player:null
  const player=(i:number)=>{
    const p=c.players[i]
    return (p.attack?c.pp:c.pk)+' #'+p.number+' '+p.name
  }
  const [focus,setFocus]=useState(c.practice?0:scorer)
  const read=useMemo(()=>c.watch?undefined:reaction(c,interval,focus),[c,interval,focus])
  const [inspect,setInspect]=useState(c.practice?0:scorer)
  const [target,setTarget]=useState(()=>c.practice?scorer:c.players.findIndex((p,i)=>p.attack&&!p.goalie&&i!==scorer))
  const [trails,setTrails]=useState(true)
  const [shape,setShape]=useState(true)
  const [lanes,setLanes]=useState(true)
  const [comparing,compare]=useState(false)
  const [whole,setWhole]=useState(false)
  const m=useMemo(()=>measure(c,Math.min(at,c.length),focus,target),[c,at,focus,target])
  const moments=useMemo(()=>c.watch?[]:reviewMoments(c,focus,target),[c,focus,target])
  const reading=!!read && tab===4 && at>=interval.start && at<=interval.end
  const full=whole || playback.spots[at].some(([x],i)=>x<8 && !c.players[i]?.goalie) ||
    (reading && (read.spot[0]<10 || read.puck[0]<10))
  function play(from:number,until=end,review=false){
    setFrame(from)
    setSession({from,until,review})
  }
  function slowReview(frame:number,from=Math.max(c.length-20,frame-6)){
    stage.current?.scrollIntoView({block:'start',behavior:'instant'})
    play(from,frame,true)
  }
  function openPanel(n:number){
    jump(n===4?interval.middle:c.length)
    setTab(n)
    side.current?.focus({preventScroll:true})
    side.current?.scrollIntoView({block:'start',behavior:'instant'})
  }
  function seekReaction(frame:number){
    jump(frame)
    stage.current?.scrollIntoView({block:'start',behavior:'instant'})
  }
  function jump(n:number){
    setSession(null)
    setFrame(Math.max(0,Math.min(n,end)))
  }
  const onKey=useEffectEvent((e:KeyboardEvent)=>{
    if(e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]') ||
      (e.target instanceof Element && e.target.closest('input,select,textarea,[contenteditable]')))return
    if(e.key===' ' && e.target instanceof Element && e.target.closest('button,a,summary,[role=button]'))return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')jump(at+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?10:1))
    else if(e.key===' ') {if(running)jump(at);else play(at===end?0:at)}
    else if(bookmark && !e.repeat && (e.key==='['||e.key===']'))bookmark.navigate(e.key==='['?-1:1)
    else return
    e.preventDefault()
  })
  useEffect(()=>{
    const handle=(event:KeyboardEvent)=>onKey(event)
    window.addEventListener('keydown',handle)
    return ()=>window.removeEventListener('keydown',handle)
  },[])
  function choose(i:number){
    setInspect(i)
    if(c.players[i].attack&&!c.players[i].goalie){
      if(i===target) setTarget(focus)
      else if(i!==scorer)setTarget(scorer)
      setFocus(i)
    }
    if(c.players[i].goalie && c.players[i].attack)setWhole(true)
  }
  const time=(frame:number)=>(frame>c.length?'+':'')+((frame-c.length)/10).toFixed(1)+' s'
  const label=time(at)
  const phase=c.watch ? 'From clip end' : post ? at===end?'Goal mouth':'After release' : at===c.length?'Est. release':at<c.length-20?'Lead-up':'Final 2 s'
  const status=post ? at===end?c.practice?'Drill complete':'Goal · '+c.name:'After release' :
    handler!==null ? player(handler) : current.kind==='transit'?'Puck in transit':'No clear control'
  return <div className="tr-layout">
    {comparing&&c.practice&&<PracticePair close={()=>compare(false)}/>}
    {import.meta.env.DEV && __TACTICAL__ && comparing && bookmark &&
      <Compare clip={c} items={bookmark.items} pins={bookmark.pins} close={()=>compare(false)}/>}
    <section className="tr-stage" ref={stage}>
      <div className="tr-top">
        {c.practice?<div><h2>Across the seam</h2><p>Watch blue #21 as #18 looks across to #24.</p></div>:
          <div><h2>{c.name}</h2><p>{c.date} · P{c.period} · {c.clock} left · {c.pp} PP vs {c.pk} PK</p></div>}
        <div className="tr-actions">
          {c.practice&&<button onClick={()=>{jump(at);compare(true)}}>Compare routes</button>}
          {import.meta.env.DEV && __TACTICAL__ && bookmark && bookmark.items.length>1 &&
            <button onClick={()=>{jump(at);compare(true)}}>Compare plays</button>}
          {bookmark && <button onClick={()=>{jump(at);bookmark.save(at)}}>
            <Flag size={16} fill={bookmark.frame===undefined?'none':'currentColor'}/>
            {bookmark.frame===undefined?'Save moment':'Update moment'}
          </button>}
          {c.video && <a href={c.video} target="_blank" rel="noreferrer">NHL highlight <ExternalLink size={15}/></a>}
        </div>
      </div>
      <Board clip={playback} at={at} focus={focus} target={target} inspect={inspect} analysis={m} full={full}
        run={run} speed={rate} onSample={setFrame}
        reaction={reading?read:undefined} traceLane={tab===1}
        handler={handler} transitStart={current.kind==='transit'?current.start:null}
        trails={trails} lanes={!post&&lanes} shape={!post&&shape} choose={choose}/>
      <div className="tr-now" data-state={current.kind}>
        <span>{post?'Finish':current.kind==='transit'?transitRead(c,current.start,at):'Estimated possession'}</span>
        <strong>{status}</strong>
      </div>
      <div className="tr-transport">
        <button className="tr-action" aria-label={running?'Pause':'Play'} onClick={()=>{
          if(running)jump(at)
          else play(at===end?0:at)
        }}>{running?<Pause/>:<Play/>}</button>
        <button aria-label="Previous frame" disabled={at===0} onClick={()=>jump(at-1)}><StepBack/></button>
        <button aria-label="Next frame" disabled={at===end} onClick={()=>jump(at+1)}><StepForward/></button>
        <select aria-label="Playback speed" value={rate} disabled={run?.review} onChange={e=>setSpeed(+e.target.value)}>
          {[.25,.5,1].map(s=><option key={s} value={s}>{s}×</option>)}
        </select>
        <button onClick={()=>jump(0)}>Start</button>
        <button disabled={c.length<20} onClick={()=>jump(c.length-20)}>−2 s</button>
        <button disabled={c.length<10} onClick={()=>jump(c.length-10)}>−1 s</button>
        <button onClick={()=>jump(c.length)}>{c.watch?'End':'Release'}</button>
      </div>
      <div className="tr-track">
        <div className="tr-between"><span>−{(c.length/10).toFixed(1)} s</span>
          <strong>{label} · {phase}</strong>
          <span>{time(end)}</span></div>
        <PuckTrack clip={c} track={track} at={at} jump={jump} description={label+' · '+phase+' · '+status}/>
      </div>
      <div className="tr-scrub">
        <button onClick={()=>jump(at-10)} disabled={at===0}>Back 1 s</button>
        <button onClick={()=>jump(at+10)} disabled={at===end}>Ahead 1 s</button>
        {bookmark?.frame!==undefined && <>
            <button onClick={()=>jump(bookmark.frame!)}>Saved · {time(bookmark.frame)}</button>
            <button onClick={()=>bookmark.save()}>Remove</button>
        </>}
      </div>
      <div className="tr-options">
        <button aria-pressed={trails} onClick={()=>setTrails(!trails)}>Trails</button>
        <button disabled={post} aria-pressed={!post&&shape} onClick={()=>setShape(!shape)}>PK shape</button>
        <button disabled={post||reading} aria-pressed={!post&&!reading&&lanes} aria-label="Show passing lines" onClick={()=>setLanes(!lanes)}>Lanes</button>
        <button aria-pressed={whole} onClick={()=>setWhole(!whole)}>{whole?'Auto zoom':'Full rink'}</button>
        <select aria-label="Inspect skater or goalie" disabled={running||post} value={inspect} onChange={e=>choose(+e.target.value)}>
          {c.players.map((p,i)=><option key={p.id} value={i}>{p.attack?c.pp:c.pk} #{p.number} {p.name}</option>)}
        </select>
      </div>
      <section className="tr-control" aria-label="Estimated possession timeline">
        <h3>Possession <small>Estimated from movement · select to review</small></h3>
        <div className="tr-runs">
          {runs.map(r=><button key={r.start} aria-pressed={at>=r.start&&at<=r.end}
            onClick={()=>{jump(r.start);choose(r.player)}}>
            <b>{player(r.player)}</b>
            <small>{time(r.start)} · {((r.end-r.start)/10).toFixed(1)} s span</small>
          </button>)}
          {!c.watch && <button className="tr-shot" aria-pressed={at>=c.length} onClick={()=>{jump(c.length);choose(scorer)}}>
            <b>{player(scorer)}</b><small>{c.practice?'Drill finish':'Credited scorer'} · 0.0 s</small>
          </button>}
        </div>
        <small>{runs.length?'Yellow ring: likely control.':'No sustained control detected.'} Blue stripes show estimated travel through open ice, not a confirmed pass. Quick touches can be missed.</small>
        {c.assists && <p>NHL assists: {c.assists.map(p=>p.name).join(', ')||'Unassisted'}</p>}
        {!c.watch && <>
          <button className="tr-review-link" onClick={()=>openPanel(3)}>Check quick touches →</button>
          <button className="tr-review-link" onClick={()=>openPanel(4)}>See PK reaction →</button>
        </>}
      </section>
      {!c.watch && <>
      {c.practice?<small>Illustration only · Same puck path in both drills. No collision or shot outcome is simulated.</small>:
        <small>10 recorded frames/s · Smoothed playback only · {end===c.length?'Ends at estimated release':'0.0 s = estimated release · finish shown for playback only'} · {c.window==='FACEOFF_START'?'Faceoff link':c.window?'Reconstructed link':'No spanning possession link'} (last 2 s)</small>}
      <details className="tr-moments">
        <summary><strong>Tactical timeline</strong><span>{moments.length} {moments.length===1?'moment':'moments'} · final 2 s</span></summary>
        <p>Studying #{c.players[focus].number} and #{c.players[target].number}. Change the pair in Lanes. Compare the start and end of each one-second window.</p>
        {moments.map(moment=>
          <div key={moment.kind} className="tr-moment" role="group" aria-label={moment.title}>
            <div>
              <strong>{moment.title}</strong>
              <small>{moment.detail}</small>
            </div>
            <div className="tr-endpoints">
              {[moment.end-10,moment.end].map((frame,i)=>
                <button key={frame} aria-pressed={at===frame} onClick={()=>{
                  jump(frame)
                  if(moment.defender!==undefined) choose(moment.defender)
                }}>
                  {i?'End':'Start'} {((frame-c.length)/10).toFixed(1)} s
                </button>)}
            </div>
          </div>)}
        <small>{moments.length?'Largest qualifying change per category.':'No changes met the review thresholds.'} These are positions, not confirmed passes or assignments.</small>
      </details>
      <Timing clip={c} at={at} jump={jump}/>
      </>}
    </section>
    <div className="tr-side" ref={side} tabIndex={-1}>
      {c.watch ? <aside className="tr-panel tr-read">
        <h2>{c.gap?'Partial clip':'Playback only'}</h2>
        <p>{c.gap?'Tracking stops '+c.gap+' frames before the archive’s goal marker.':'The clip ends at the archive’s goal marker.'} The release isn’t verified. Zero means the end of this clip.</p>
        <h3>Last {m.elapsed.toFixed(1)} s · Puck travel</h3>
        <p>Along the ice: {m.puck.ns.toFixed(1)} ft · Across: {m.puck.ew.toFixed(1)} ft</p>
        <h3>At this frame</h3>
        <p>Closest penalty killer to puck: {m.nearPuck.toFixed(1)} ft</p>
        <p>PK width: {m.width.toFixed(1)} ft · Depth: {m.depth.toFixed(1)} ft</p>
        <p>Following {player(inspect)}</p>
        <p>Positions and estimated control are for viewing only. This clip is excluded from team statistics.</p>
      </aside> : <>
      {post && <aside className="tr-panel tr-read">
        <h2>{c.practice?'Drill complete':'Goal · '+c.name}</h2>
        <p>{c.practice?'Switch the defensive route and compare the same play. The puck follows a scripted path.':'Tracking continues to the goal mouth. The exact crossing time and any deflections are unknown.'}</p>
        <button className="tr-action" onClick={()=>play(0)}>{c.practice?'Replay drill':'Replay goal'}</button>
        <button onClick={()=>jump(c.length)}>Review release</button>
        <button onClick={()=>openPanel(3)}>Check quick touches</button>
        <button onClick={()=>openPanel(4)}>See PK reaction</button>
      </aside>}
      <div hidden={post}><Panel clip={c} at={Math.min(at,c.length)} focus={focus} inspect={inspect} target={target} analysis={m} choose={choose}
        running={running} aim={setTarget} jump={jump} cues={track.cues} slowReview={slowReview} tab={tab} seek={seekReaction}
        setTab={n=>{if(n===4)jump(interval.middle);setTab(n)}}>
        {tab===4 && read && <ReactionPanel clip={c} at={at} read={read} windows={windows} inspect={inspect}
          selectWindow={n=>{setWindowIndex(n);jump(windows[n].middle)}} choose={choose}
          seek={seekReaction} watch={()=>slowReview(interval.end,interval.start)}/>}
      </Panel></div>
      </>}
    </div>
  </div>
}

type Bookmark={items:Entry[]; pins:Record<string,number>; frame?:number; save:(n?:number)=>void; navigate:(offset:number)=>void}
function Loader({item,autoplay,bookmark}:{item:Entry;autoplay:boolean;bookmark:Bookmark}){
  const {clip,failed}=useClip(item)
  if(failed)return <p role="alert">Sequence unavailable or mismatched. Check the local export.</p>
  return clip?<Screen clip={clip} autoplay={autoplay && bookmark.frame===undefined} bookmark={bookmark}/>:<p role="status">Loading positions…</p>
}
function median(list:Summary[],k:'ns'|'ew'){
  const values=list.map(c=>c[k]).sort((a,b)=>a-b)
  return ((values[Math.floor((values.length-1)/2)]+values[Math.floor(values.length/2)])/2).toFixed(1)
}

function Breakdown({list,role,pick}:{list:Summary[];role:'pp'|'pk';pick:(team:string,season:number)=>void}){
  const groups=new Map<string,Summary[]>()
  for(const c of list){
    const key=c[role]+' '+seasonLabel(c.year)
    if(!groups.has(key))groups.set(key,[])
    groups.get(key)!.push(c)
  }
  return <details className="tr-groups">
    <summary>Compare {role.toUpperCase()} teams and seasons · {groups.size} {groups.size===1?'group':'groups'}</summary>
    <p>Final two seconds of analysis clips only. Choose NHL above for other teams. Select a row to review its plays.</p>
    <small>Median puck travel in feet. “More sideways” counts goals with more east–west than north–south travel. These are not success rates.</small>
    {[...groups].sort(([a],[b])=>a.localeCompare(b)).map(([key,rows])=>
      <button key={key} onClick={()=>pick(rows[0][role],rows[0].year)}>
        <b>{key}</b>
        <span>Games: {new Set(rows.map(c=>c.key.split('-')[0])).size} · Goals: {rows.length}</span>
        <span>N–S: {median(rows,'ns')} · E–W: {median(rows,'ew')}</span>
        <span>More sideways: {rows.filter(c=>c.ew>c.ns).length}/{rows.length}</span>
        <span>Faceoff links: {rows.filter(c=>c.window==='FACEOFF_START').length}</span>
      </button>)}
  </details>
}

function currentShot() {
  return new URLSearchParams(location.hash.split('?')[1]).get('shot')
}

function Library({items,shot}:{items:Entry[];shot:string|null}) {
  const {pins,save,temporary}=useMoments()
  const [last]=useState(()=>{
    try{return JSON.parse(sessionStorage.getItem('pk-lab:browse:v1')??'null')}
    catch{return null}
  })
  const direct=items.find(c=>c.year+'-'+c.id===(shot??last?.shot))
  const resume=direct && last?.shot===direct.year+'-'+direct.id ? last : null
  const initial=direct??items.find(c=>c.id===205850114 && c.year===2025)
  const [year,setYear]=useState<number>(resume?.year??initial?.year??2025)
  const [team,setTeam]=useState<string>(resume?.team??initial?.pp??'EDM')
  const [role,setRole]=useState<'pp'|'pk'>(resume?.role==='pk'?'pk':'pp')
  const [query,search]=useState<string>(typeof resume?.query==='string'?resume.query:'')
  const [sort,order]=useState<string>(resume?.sort??'newest')
  const [saved,onlySaved]=useState(!!resume?.saved && !!direct && pins[direct.key]!==undefined)
  const [filtersOpen,toggleFilters]=useState(false)
  const [index,move]=useState(initial?.key)
  const [autoplay,setAutoplay]=useState(shot!==null&&!resume)
  const [missing,hide]=useState(shot!==null&&!direct)
  const teams=useMemo(()=>Array.from(new Set(items.filter(c=>!year||year===c.year).flatMap(c=>[c.pp,c.pk]))).sort(),[items,year])
  const list=useMemo(()=>{
    const q=query.toLowerCase().trim()
    const metric=sort==='ew'||sort==='ns'?sort:null
    return items.filter(c=>(!year||year===c.year) && (!team||c[role]===team)
      && (!saved||pins[c.key]!==undefined) && (!metric||!c.watch)
      && (c.name+' '+c.pp+' '+c.pk+' '+c.date).toLowerCase().includes(q))
      .sort((a,b)=>(metric && !a.watch && !b.watch ? b[metric]-a[metric] : sort==='long'?b.length-a.length:0)
        || (sort==='oldest'?a.date.localeCompare(b.date):b.date.localeCompare(a.date))
        || a.key.split('-')[0].localeCompare(b.key.split('-')[0])
        || a.period-b.period||b.clock.localeCompare(a.clock)||a.key.localeCompare(b.key))
  },[items,year,team,role,query,sort,saved,pins])
  const research=useMemo(()=>list.filter((item):item is Summary=>!item.watch),[list])
  const pos=Math.max(0,list.findIndex(c=>c.key===index))
  const item=list[pos]
  const reset=()=>{move(undefined);hide(false);setAutoplay(false)}
  const selectGoal=(key:string)=>{move(key);hide(false);setAutoplay(true)}
  function browse(only:boolean){
    setYear(0);setTeam('');search('');order('newest');onlySaved(only)
    move(item?.key);hide(false);setAutoplay(false)
  }
  useEffect(()=>{
    if(missing)return
    const shot=item?item.year+'-'+item.id:null
    history.replaceState(history.state,'',shot?'#/replay?shot='+shot:'#/replay')
    if(shot)try{
      sessionStorage.setItem('pk-lab:browse:v1',JSON.stringify({shot,year,team,role,query,sort,saved}))
    }catch{ /* the URL still identifies the goal */ }
  },[item,missing,year,team,role,query,sort,saved])
  return <main className="ice-lab tactical">
    <div className="ice-title">
      <div><h1>Tactical replay</h1>
        <div className="ice-sub">5 on 4 · Private · {list.length.toLocaleString('en-US')} of {items.length.toLocaleString('en-US')} goals
          {(team || year || query || saved || sort!=='newest') ? <button className="tr-all" onClick={()=>browse(false)}>Show all</button> : null}
          <button className="tr-all" aria-pressed={saved} onClick={()=>browse(!saved)}>Saved ({Object.keys(pins).length})</button>
        </div>
        {temporary && <small role="status">Storage unavailable. Saved for this view only.</small>}
      </div>
      <button className="tr-toggle" aria-expanded={filtersOpen}
        aria-controls="tr-team tr-search tr-sort" onClick={()=>toggleFilters(!filtersOpen)}>
        <SlidersHorizontal size={16} aria-hidden/>
        {filtersOpen?'Hide filters':'Filters'} · {team||'NHL'} {role.toUpperCase()} · {year?seasonLabel(year):'All seasons'}{query?' · Search':''}
      </button>
      <div id="tr-team" className="tr-filters">
        <select aria-label="Replay season" value={year} onChange={e=>{setYear(+e.target.value);if(team==='ARI'||team==='UTA')setTeam('');reset()}}>
          {[2025,2024,2023,0].map(y=><option key={y} value={y}>{y?seasonLabel(y):'All seasons'}</option>)}
        </select>
        <select aria-label="Replay team" value={team} onChange={e=>{setTeam(e.target.value);reset()}}>
          <option value="">NHL</option>{teams.map(t=><option key={t}>{t}</option>)}
        </select>
        <div className="ice-switch">{(['pp','pk'] as const).map(s=><button key={s} aria-pressed={role===s}
          onClick={()=>{setRole(s);reset()}}>{s==='pp'?'Power play':'Penalty kill'}</button>)}</div>
      </div>
    </div>
    <div className="tr-picker">
      <input id="tr-search" type="search" aria-label="Find goal" value={query} placeholder="Scorer, team or date" onChange={e=>{search(e.target.value);reset()}}/>
      <select id="tr-sort" aria-label="Sort plays" value={sort} onChange={e=>{order(e.target.value);reset()}}>
        <option value="newest">Newest games</option><option value="oldest">Oldest games</option>
        <option value="ew">East–west · analysis only</option>
        <option value="ns">North–south · analysis only</option><option value="long">Longest lead-up</option>
      </select>
      <GoalPicker list={list} pos={pos} pins={pins} choose={selectGoal}/>
      <div className="tr-step">
        <button aria-label="Previous goal" disabled={!pos} onClick={()=>selectGoal(list[pos-1].key)}><ChevronLeft/></button>
        <span>{list.length?pos+1:0} of {list.length}</span>
        <button aria-label="Next goal" disabled={pos+1>=list.length} onClick={()=>selectGoal(list[pos+1].key)}><ChevronRight/></button>
      </div>
    </div>
    {missing?<p role="status">No playable tracking for this goal. <button onClick={reset}>Browse available goals</button></p>:
      !item?<p role="status">No matching goals. <button onClick={()=>browse(false)}>Show league</button></p>:
      <>
        <Loader item={item} key={item.key} autoplay={autoplay} bookmark={{
          items,pins,frame:pins[item.key],save:n=>save(item.key,n),
          navigate:offset=>{const next=list[pos+offset];if(next)selectGoal(next.key)}
        }}/>
        {!item.watch && <div className="tr-foot"><strong>Final 2 s · Puck travel</strong>
          <span>North–south {item.ns} ft · median {median(research,'ns')} ft</span>
          <span>East–west {item.ew} ft · median {median(research,'ew')} ft</span>
          <small>Analysis only: {research.length} goals · Games: {new Set(research.map(c=>c.key.split('-')[0])).size}. No non-goal comparison.</small>
        </div>}
        {!!research.length && <Breakdown list={research} role={role} pick={(t,y)=>{setTeam(t);setYear(y);reset()}}/>}
      </>}
  </main>
}

function Practice(){
  const [cover,setCover]=useState(false)
  const clip=useMemo(()=>practice(cover),[cover])
  return <main className="ice-lab tactical">
    <div className="ice-title">
      <div><h1>Practice replay</h1>
        <div className="ice-sub">5 on 4 · Fictional drill, not NHL tracking</div></div>
      <div className="ice-switch" role="group" aria-label="Defensive route">
        <button aria-pressed={!cover} onClick={()=>setCover(false)}>Hold low</button>
        <button aria-pressed={cover} onClick={()=>setCover(true)}>Step into lane</button>
      </div>
    </div>
    <Screen clip={clip} autoplay={false}/>
  </main>
}

export default function Replay({practiceMode}:{practiceMode:boolean}){
  if(import.meta.env.DEV && __TACTICAL__ && !practiceMode)return <PrivateReplay/>
  return <Practice/>
}

function PrivateReplay(){
  const [{shot,revision},setShot]=useState(()=>({shot:currentShot(),revision:0}))
  useEffect(()=>{
    const sync=()=>{
      const next=currentShot()
      setShot(prev=>({shot:next,revision:prev.revision+1}))
    }
    window.addEventListener('hashchange',sync)
    return ()=>window.removeEventListener('hashchange',sync)
  },[])
  const [items,setItems]=useState<Entry[]>()
  const [limited,setLimited]=useState(false)
  useEffect(()=>{
    const controller=new AbortController()
    Promise.all([read<Summary[]>('index',controller.signal),
      read<WatchSummary[]>('watch/index',controller.signal).catch(()=>{
        if(!controller.signal.aborted)setLimited(true)
        return []
      })]).then(([base,watch])=>{
        if(!controller.signal.aborted)setItems([...base,...watch])
      }).catch(()=>{if(!controller.signal.aborted)setItems([])})
    return ()=>controller.abort()
  },[])
  if(!items)return <p role="status">Loading replay index…</p>
  if(!items.length)return <p role="alert">Private replay library unavailable. Check the local export.</p>
  return <>{limited && <p role="alert">Extra replays unavailable. Showing research clips only.</p>}
    <Library key={revision} items={items} shot={shot}/></>
}
