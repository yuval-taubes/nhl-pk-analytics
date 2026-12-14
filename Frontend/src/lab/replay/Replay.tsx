import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, ExternalLink, Pause, Play, StepBack, StepForward } from 'lucide-react'
import Board from './Board'
import Panel from './Panel'
import Timing from './Timing'
import { checkClip, measure, reviewMoments, type Summary, type Clip } from './geometry'
import PuckTrack from './PuckTrack'
import { timeline, transitRead } from './timeline'
import { reaction, reactionWindows } from './reaction'
import ReactionPanel from './ReactionPanel'
import { practice } from './practice'
import { seasonLabel } from '../data'
import './replay.css'

async function read<T,>(key:string,signal:AbortSignal):Promise<T> {
  const response=await fetch('/__tactical/'+key+'.json',{signal})
  if(!response.ok) throw Error('Missing review file')
  return response.json()
}

function Screen({clip:c,autoplay}:{clip:Clip;autoplay:boolean}) {
  const scorer=c.players.findIndex(p=>p.id===c.scorer)
  const [running,start]=useState(()=>autoplay && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [at,setFrame]=useState(c.practice?37:running?0:c.length-20)
  const [speed,setSpeed]=useState(1)
  const [reviewEnd,setReviewEnd]=useState<number|null>(null)
  const [tab,setTab]=useState(c.practice?1:0)
  const stage=useRef<HTMLElement>(null)
  const side=useRef<HTMLDivElement>(null)
  const playback=useMemo(()=>c.finish?.length ? {...c,spots:c.spots.concat(c.finish)} : c,[c])
  const end=playback.spots.length-1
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
  const read=useMemo(()=>reaction(c,interval,focus),[c,interval,focus])
  const [inspect,setInspect]=useState(c.practice?0:scorer)
  const [target,setTarget]=useState(()=>c.practice?scorer:c.players.findIndex((p,i)=>p.attack&&!p.goalie&&i!==scorer))
  const [trails,setTrails]=useState(true)
  const [shape,setShape]=useState(true)
  const [lanes,setLanes]=useState(true)
  const [whole,setWhole]=useState(false)
  const m=useMemo(()=>measure(c,Math.min(at,c.length),focus,target),[c,at,focus,target])
  const moments=useMemo(()=>reviewMoments(c,focus,target),[c,focus,target])
  const reading=tab===4 && at>=interval.start && at<=interval.end
  const full=whole || playback.spots[at].some(([x],i)=>x<8 && !c.players[i]?.goalie) ||
    (reading && (read.spot[0]<10 || read.puck[0]<10))
  const stop=reviewEnd??end
  useEffect(()=>{
    if(!running)return
    const timer=setInterval(()=>setFrame(t=>Math.min(stop,t+1)),reviewEnd===null?100/speed:400)
    return ()=>clearInterval(timer)
  },[running,speed,stop,reviewEnd])
  if(running && at===stop){
    start(false)
    setReviewEnd(null)
  }
  function slowReview(frame:number,from=Math.max(c.length-20,frame-6)){
    stage.current?.scrollIntoView({block:'start',behavior:'instant'})
    setFrame(from)
    setReviewEnd(frame)
    start(true)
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
    start(false)
    setReviewEnd(null)
    setFrame(Math.max(0,Math.min(n,end)))
  }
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
  const phase=post ? at===end?'Goal mouth':'After release' : at===c.length?'Est. release':at<c.length-20?'Lead-up':'Final 2 s'
  const status=post ? at===end?c.practice?'Drill complete':'Goal · '+c.name:'After release' :
    handler!==null ? player(handler) : current.kind==='transit'?'Puck in transit':'No clear control'
  return <div className="tr-layout">
    <section className="tr-stage" ref={stage}>
      <div className="tr-top">
        {c.practice?<div><h2>Across the seam</h2><p>Watch blue #21 as #18 looks across to #24.</p></div>:
          <div><h2>{c.name}</h2><p>{c.date} · P{c.period} · {c.clock} left · {c.pp} PP vs {c.pk} PK</p></div>}
        {c.video && <a href={c.video} target="_blank" rel="noreferrer">NHL highlight <ExternalLink size={15}/></a>}
      </div>
      <Board clip={playback} at={at} focus={focus} target={target} inspect={inspect} analysis={m} full={full} running={running}
        reaction={reading?read:undefined} traceLane={tab===1}
        handler={handler} transitStart={current.kind==='transit'?current.start:null}
        trails={trails} lanes={!post&&lanes} shape={!post&&shape} choose={choose}/>
      <div className="tr-now" data-state={current.kind}>
        <span>{post?'Finish':current.kind==='transit'?transitRead(c,current.start,at):'Estimated possession'}</span>
        <strong>{status}</strong>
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
      <div className="tr-track">
        <div className="tr-between"><span>−{(c.length/10).toFixed(1)} s</span>
          <strong>{label} · {phase}</strong>
          <span>{time(end)}</span></div>
        <PuckTrack clip={c} track={track} at={at} jump={jump} description={label+' · '+phase+' · '+status}/>
        <div className="tr-transport">
          <button className="tr-action" aria-label={running?'Pause':'Play'} onClick={()=>{
            if(at===end)setFrame(0)
            setReviewEnd(null)
            start(!running)
          }}>{running?<Pause/>:<Play/>}</button>
          <button aria-label="Previous frame" disabled={at===0} onClick={()=>jump(at-1)}><StepBack/></button>
          <button aria-label="Next frame" disabled={at===end} onClick={()=>jump(at+1)}><StepForward/></button>
          <select aria-label="Playback speed" value={reviewEnd===null?speed:.25} disabled={reviewEnd!==null} onChange={e=>setSpeed(+e.target.value)}>
            {[.25,.5,1].map(s=><option key={s} value={s}>{s}×</option>)}
          </select>
          <button onClick={()=>jump(0)}>Start</button>
          <button onClick={()=>jump(c.length-20)}>−2 s</button>
          <button onClick={()=>jump(c.length-10)}>−1 s</button>
          <button onClick={()=>jump(c.length)}>Release</button>
        </div>
      </div>
      <section className="tr-control" aria-label="Estimated possession timeline">
        <h3>Possession <small>Estimated from movement · select to review</small></h3>
        <div className="tr-runs">
          {runs.map(r=><button key={r.start} aria-pressed={at>=r.start&&at<=r.end}
            onClick={()=>{jump(r.start);choose(r.player)}}>
            <b>{player(r.player)}</b>
            <small>{time(r.start)} · {((r.end-r.start)/10).toFixed(1)} s span</small>
          </button>)}
          <button className="tr-shot" aria-pressed={at>=c.length} onClick={()=>{jump(c.length);choose(scorer)}}>
            <b>{player(scorer)}</b><small>{c.practice?'Drill finish':'Credited scorer'} · 0.0 s</small>
          </button>
        </div>
        <small>{runs.length?'Yellow ring: likely control.':'No sustained control detected.'} Blue stripes show estimated travel through open ice, not a confirmed pass. Quick touches can be missed.</small>
        {c.assists && <p>NHL assists: {c.assists.map(p=>p.name).join(', ')||'Unassisted'}</p>}
        <button className="tr-review-link" onClick={()=>openPanel(3)}>Check quick touches →</button>
        <button className="tr-review-link" onClick={()=>openPanel(4)}>See PK reaction →</button>
      </section>
      {c.practice?<small>Illustration only · Same puck path in both drills. No collision or shot outcome is simulated.</small>:
        <small>10 frames/s · {end===c.length?'Ends at estimated release':'0.0 s = estimated release · finish shown for playback only'} · {c.window==='FACEOFF_START'?'Faceoff link':c.window?'Reconstructed link':'No spanning possession link'} (last 2 s)</small>}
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
    </section>
    <div className="tr-side" ref={side} tabIndex={-1}>
      {post && <aside className="tr-panel tr-read">
        <h2>{c.practice?'Drill complete':'Goal · '+c.name}</h2>
        <p>{c.practice?'Switch the defensive route and compare the same play. The puck follows a scripted path.':'Tracking continues to the goal mouth. The exact crossing time and any deflections are unknown.'}</p>
        <button className="tr-action" onClick={()=>{setFrame(0);start(true)}}>{c.practice?'Replay drill':'Replay goal'}</button>
        <button onClick={()=>jump(c.length)}>Review release</button>
        <button onClick={()=>openPanel(3)}>Check quick touches</button>
        <button onClick={()=>openPanel(4)}>See PK reaction</button>
      </aside>}
      <div hidden={post}><Panel clip={c} at={Math.min(at,c.length)} focus={focus} inspect={inspect} target={target} analysis={m} choose={choose}
        running={running} aim={setTarget} jump={jump} cues={track.cues} slowReview={slowReview} tab={tab} seek={seekReaction}
        setTab={n=>{if(n===4)jump(interval.middle);setTab(n)}}>
        {tab===4 && <ReactionPanel clip={c} at={at} read={read} windows={windows} inspect={inspect}
          selectWindow={n=>{setWindowIndex(n);jump(windows[n].middle)}} choose={choose}
          seek={seekReaction} watch={()=>slowReview(interval.end,interval.start)}/>}
      </Panel></div>
    </div>
  </div>
}

function Loader({item,autoplay}:{item:Summary;autoplay:boolean}){
  const [clip,setClip]=useState<Clip>()
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    const controller=new AbortController()
    read<Clip>(item.key,controller.signal).then(c=>setClip(checkClip(c,item)))
      .catch(()=>{if(!controller.signal.aborted)setFailed(true)})
    return ()=>controller.abort()
  },[item])
  if(failed)return <p role="alert">Sequence unavailable or mismatched. Check the local export.</p>
  return clip?<Screen clip={clip} autoplay={autoplay}/>:<p role="status">Loading positions…</p>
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
    <p>Final two seconds of filtered goals. Choose NHL above for other teams. Select a row to review its plays.</p>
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

function Library({items,shot}:{items:Summary[];shot:string|null}) {
  const initial=items.find(c=>shot!==null ? c.year+'-'+c.id===shot : c.id===205850114 && c.year===2025)
  const [year,setYear]=useState(initial?.year??2025)
  const [team,setTeam]=useState(initial?.pp??'EDM')
  const [role,setRole]=useState<'pp'|'pk'>('pp')
  const [query,search]=useState('')
  const [sort,order]=useState('newest')
  const [index,move]=useState(initial?.key)
  const [autoplay,setAutoplay]=useState(shot!==null)
  const [missing,hide]=useState(shot!==null&&!initial)
  const teams=useMemo(()=>Array.from(new Set(items.filter(c=>!year||year===c.year).flatMap(c=>[c.pp,c.pk]))).sort(),[items,year])
  const list=useMemo(()=>{
    const q=query.toLowerCase().trim()
    return items.filter(c=>(!year||year===c.year) && (!team||(role==='pp'?c.pp:c.pk)===team)
      && (c.name+' '+c.pp+' '+c.pk+' '+c.date).toLowerCase().includes(q))
      .sort((a,b)=>(sort==='ew'?b.ew-a.ew:sort==='ns'?b.ns-a.ns:sort==='long'?b.length-a.length:0)
        || b.date.localeCompare(a.date)||a.period-b.period||b.clock.localeCompare(a.clock))
  },[items,year,team,role,query,sort])
  const pos=Math.max(0,list.findIndex(c=>c.key===index))
  const item=list[pos]
  const reset=()=>{move(undefined);hide(false);setAutoplay(false)}
  const selectGoal=(key:string)=>{move(key);hide(false);setAutoplay(true)}
  useEffect(()=>{
    if(missing)return
    // Keep refresh/share links accurate without resetting library filters.
    history.replaceState(history.state,'',item?'#/replay?shot='+item.year+'-'+item.id:'#/replay')
  },[item,missing])
  return <main className="ice-lab tactical">
    <div className="ice-title">
      <div><h1>Tactical replay</h1>
        <div className="ice-sub">5 on 4 · Screened goals only · Private research</div></div>
      <div className="tr-filters">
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
      <input type="search" aria-label="Find goal" value={query} placeholder="Scorer, team or date" onChange={e=>{search(e.target.value);reset()}}/>
      <select aria-label="Sort plays" value={sort} onChange={e=>{order(e.target.value);reset()}}>
        <option value="newest">Most recent</option><option value="ew">East–west travel ↓</option>
        <option value="ns">North–south travel ↓</option><option value="long">Longest lead-up</option>
      </select>
      <select aria-label="Choose goal" value={item?.key??''} onChange={e=>selectGoal(e.target.value)}>
        {list.map(c=><option key={c.key} value={c.key}>{c.date} · {c.pp} vs {c.pk} · {c.name} · P{c.period} {c.clock}</option>)}
      </select>
      <div className="tr-step">
        <button aria-label="Previous goal" disabled={!pos} onClick={()=>selectGoal(list[pos-1].key)}><ChevronLeft/></button>
        <span>{list.length?pos+1:0} of {list.length}</span>
        <button aria-label="Next goal" disabled={pos+1>=list.length} onClick={()=>selectGoal(list[pos+1].key)}><ChevronRight/></button>
      </div>
    </div>
    {missing?<p role="status">No screened replay for this link. <button onClick={reset}>Browse available goals</button></p>:
      !item?<p role="status">No matching goals. <button onClick={()=>{search('');setTeam('');reset()}}>Show league</button></p>:
      <>
        <Loader item={item} key={item.key} autoplay={autoplay}/>
        <div className="tr-foot"><strong>Final 2 s · Puck travel</strong>
          <span>North–south {item.ns} ft · median {median(list,'ns')} ft</span>
          <span>East–west {item.ew} ft · median {median(list,'ew')} ft</span>
          <small>Filtered sample: {list.length} goals · Games: {new Set(list.map(c=>c.key.split('-')[0])).size}. No non-goal comparison.</small>
        </div>
        <Breakdown list={list} role={role} pick={(t,y)=>{setTeam(t);setYear(y);reset()}}/>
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
  const [items,setItems]=useState<Summary[]>()
  useEffect(()=>{
    const controller=new AbortController()
    read<Summary[]>('index',controller.signal).then(setItems).catch(()=>{if(!controller.signal.aborted)setItems([])})
    return ()=>controller.abort()
  },[])
  if(!items)return <p role="status">Loading replay index…</p>
  if(!items.length)return <p role="alert">Private replay library unavailable. Check the local export.</p>
  return <Library key={revision} items={items} shot={shot}/>
}
