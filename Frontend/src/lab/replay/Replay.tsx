import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { ChevronLeft, ChevronRight, ExternalLink, Pause, Play, StepBack, StepForward } from 'lucide-react'
import Board from './Board'
import Panel from './Panel'
import Timing from './Timing'
import { checkClip, measure, reviewMoments, type Summary, type Clip } from './geometry'
import { seasonLabel } from '../data'
import './replay.css'

async function read<T,>(key:string,signal:AbortSignal):Promise<T> {
  const response=await fetch('/__tactical/'+key+'.json',{signal})
  if(!response.ok) throw Error('Missing review file')
  return response.json()
}

function Screen({clip:c}:{clip:Clip}) {
  const scorer=c.players.findIndex(p=>p.id===c.scorer)
  const [at,setFrame]=useState(c.length-20)
  const [running,start]=useState(false)
  const [speed,setSpeed]=useState(.5)
  const [focus,setFocus]=useState(scorer)
  const [inspect,setInspect]=useState(scorer)
  const [target,setTarget]=useState(()=>c.players.findIndex((p,i)=>p.attack&&!p.goalie&&i!==scorer))
  const [trails,setTrails]=useState(true)
  const [shape,setShape]=useState(true)
  const [lanes,setLanes]=useState(true)
  const [whole,setWhole]=useState(false)
  const m=useMemo(()=>measure(c,at,focus,target),[c,at,focus,target])
  const moments=useMemo(()=>reviewMoments(c,focus,target),[c,focus,target])
  const full=whole || c.spots[at].some(([x],i)=>x<8 && !c.players[i]?.goalie)
  useEffect(()=>{
    if(!running)return
    const timer=setInterval(()=>setFrame(t=>Math.min(c.length,t+1)),100/speed)
    return ()=>clearInterval(timer)
  },[running,speed,c.length])
  if(running && at===c.length)start(false)
  function jump(n:number){
    start(false)
    setFrame(Math.max(0,Math.min(n,c.length)))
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
  const label=((at-c.length)/10).toFixed(1)+' s'
  return <div className="tr-layout">
    <section className="tr-stage">
      <div className="tr-top">
        <div><h2>{c.name}</h2><p>{c.date} · P{c.period} · {c.clock} left · {c.pp} PP vs {c.pk} PK</p></div>
        {c.video && <a href={c.video} target="_blank" rel="noreferrer">NHL highlight <ExternalLink size={15}/></a>}
      </div>
      <Board clip={c} at={at} focus={focus} target={target} inspect={inspect} analysis={m} full={full} running={running}
        trails={trails} lanes={lanes} shape={shape} choose={choose}/>
      <div className="tr-options">
        <button aria-pressed={trails} onClick={()=>setTrails(!trails)}>Trails</button>
        <button aria-pressed={shape} onClick={()=>setShape(!shape)}>PK shape</button>
        <button aria-pressed={lanes} aria-label="Show passing lines" onClick={()=>setLanes(!lanes)}>Lanes</button>
        <button aria-pressed={whole} onClick={()=>setWhole(!whole)}>{whole?'Auto zoom':'Full rink'}</button>
        <select aria-label="Inspect skater or goalie" disabled={running} value={inspect} onChange={e=>choose(+e.target.value)}>
          {c.players.map((p,i)=><option key={p.id} value={i}>{p.attack?c.pp:c.pk} #{p.number} {p.name}</option>)}
        </select>
      </div>
      <div className="tr-track">
        <div className="tr-between"><span>−{(c.length/10).toFixed(1)} s</span>
          <strong>{label} · {at===c.length?'Est. release':at<c.length-20?'Lead-up':'Screened window'}</strong>
          <span>0.0 s</span></div>
        <input type="range" min={0} max={c.length} value={at} aria-label="Frame before estimated release"
          aria-valuetext={label} onChange={e=>jump(+e.target.value)}/>
        <div className="tr-transport">
          <button className="tr-action" aria-label={running?'Pause':'Play'} onClick={()=>{
            if(at===c.length)setFrame(0)
            start(!running)
          }}>{running?<Pause/>:<Play/>}</button>
          <button aria-label="Previous frame" disabled={at===0} onClick={()=>jump(at-1)}><StepBack/></button>
          <button aria-label="Next frame" disabled={at===c.length} onClick={()=>jump(at+1)}><StepForward/></button>
          <select aria-label="Playback speed" value={speed} onChange={e=>setSpeed(+e.target.value)}>
            {[.25,.5,1].map(s=><option key={s} value={s}>{s}×</option>)}
          </select>
          <button onClick={()=>jump(0)}>Start</button>
          <button onClick={()=>jump(c.length-20)}>−2 s</button>
          <button onClick={()=>jump(c.length-10)}>−1 s</button>
          <button onClick={()=>jump(c.length)}>Release</button>
        </div>
      </div>
      <small>10 frames/s · Estimated release, not goal time · {c.window==='FACEOFF_START'?'Faceoff link':c.window?'Reconstructed link':'No spanning possession link'} · Final 2 s only</small>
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
    <Panel clip={c} at={at} focus={focus} inspect={inspect} target={target} analysis={m} choose={choose}
      running={running} aim={setTarget} jump={jump}/>
  </div>
}

function Loader({item}:{item:Summary}){
  const [clip,setClip]=useState<Clip>()
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    const controller=new AbortController()
    read<Clip>(item.key,controller.signal).then(c=>setClip(checkClip(c,item)))
      .catch(()=>{if(!controller.signal.aborted)setFailed(true)})
    return ()=>controller.abort()
  },[item])
  if(failed)return <p role="alert">Sequence unavailable or mismatched. Check the local export.</p>
  return clip?<Screen clip={clip}/>:<p role="status">Loading positions…</p>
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

function subscribeShot(notify:()=>void) {
  window.addEventListener('hashchange',notify)
  return ()=>window.removeEventListener('hashchange',notify)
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
  const reset=()=>{move(undefined);hide(false)}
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
      <select aria-label="Choose goal" value={item?.key??''} onChange={e=>{move(e.target.value);hide(false)}}>
        {list.map(c=><option key={c.key} value={c.key}>{c.date} · {c.pp} vs {c.pk} · {c.name} · P{c.period} {c.clock}</option>)}
      </select>
      <div className="tr-step">
        <button aria-label="Previous goal" disabled={!pos} onClick={()=>{move(list[pos-1].key);hide(false)}}><ChevronLeft/></button>
        <span>{list.length?pos+1:0} of {list.length}</span>
        <button aria-label="Next goal" disabled={pos+1>=list.length} onClick={()=>{move(list[pos+1].key);hide(false)}}><ChevronRight/></button>
      </div>
    </div>
    {missing?<p role="status">No screened replay for this link. <button onClick={reset}>Browse available goals</button></p>:
      !item?<p role="status">No matching goals. <button onClick={()=>{search('');setTeam('');reset()}}>Show league</button></p>:
      <>
        <Loader item={item} key={item.key}/>
        <div className="tr-foot"><strong>Final 2 s · Puck travel</strong>
          <span>North–south {item.ns} ft · median {median(list,'ns')} ft</span>
          <span>East–west {item.ew} ft · median {median(list,'ew')} ft</span>
          <small>Filtered sample: {list.length} goals · Games: {new Set(list.map(c=>c.key.split('-')[0])).size}. No non-goal comparison.</small>
        </div>
        <Breakdown list={list} role={role} pick={(t,y)=>{setTeam(t);setYear(y);reset()}}/>
      </>}
  </main>
}

export default function Replay(){
  const shot=useSyncExternalStore(subscribeShot,currentShot)
  const [items,setItems]=useState<Summary[]>()
  useEffect(()=>{
    const controller=new AbortController()
    read<Summary[]>('index',controller.signal).then(setItems).catch(()=>{if(!controller.signal.aborted)setItems([])})
    return ()=>controller.abort()
  },[])
  if(!items)return <p role="status">Loading replay index…</p>
  if(!items.length)return <p role="alert">Private replay library unavailable. Check the local export.</p>
  return <Library key={shot===null?'default':'shot:'+shot} items={items} shot={shot}/>
}
