import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play, StepBack, StepForward, X } from 'lucide-react'
import { BoardView } from './Board'
import { practice } from './practice'
import GoalPicker from './GoalPicker'
import { measure, type Clip, type Entry, type WatchClip } from './geometry'
import { overlap, type Run } from './playback'
import { timeline } from './timeline'
import { useClip } from './useClip'
import { usePlaybackPosition } from './usePlaybackPosition'

type ReplayClip=Clip|WatchClip
type Pins=Record<string,number>
const endOf=(c:ReplayClip)=>c.length+(c.finish?.length??0)
const stamp=(n:number)=>(n>0?'+':'')+(n/10).toFixed(1)+' s'
function saved(c:ReplayClip,pins:Pins){
  const n=pins[c.key]
  return Number.isInteger(n)&&n>=0&&n<=endOf(c)?n:undefined
}

function useComparisonDialog(){
  const dialog=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const node=dialog.current!
    node.showModal()
    return ()=>node.close()
  },[])
  return dialog
}

export function PracticePair({close}:{close:()=>void}){
  const dialog=useComparisonDialog()
  const a=useMemo(()=>practice(false),[])
  const b=useMemo(()=>practice(true),[])
  return <dialog ref={dialog} className="tr-compare" aria-label="Compare routes" onCancel={close}>
    <header>
      <h2>Compare routes</h2><span>Fictional drill</span>
      <button aria-label="Close comparison" onClick={close}><X/></button>
    </header>
    <div className="tr-align">Follow blue #21. How close does he get to the line from #18 to #24?</div>
    <Pair a={a} b={b} sync={overlap(endOf(a),endOf(b),37,37)} savedPair/>
  </dialog>
}

export default function Compare({clip,items,pins,close}:{
  clip:ReplayClip; items:Entry[]; pins:Pins; close:()=>void
}){
  const dialog=useComparisonDialog()
  const list=useMemo(()=>{
    const game=clip.key.split('-')[0]
    const rank=(e:Entry)=>(pins[e.key]===undefined?4:0)+
      (e.key.startsWith(game+'-')?0:e.pp===clip.pp?1:e.pk===clip.pk?2:3)
    return items.filter(e=>e.key!==clip.key).sort((a,b)=>
      rank(a)-rank(b)||b.date.localeCompare(a.date)||a.period-b.period||b.clock.localeCompare(a.clock))
  },[clip,items,pins])
  const [pos,select]=useState(0)
  const item=list[pos]
  return <dialog ref={dialog} className="tr-compare" aria-label="Compare plays" onCancel={close}>
    <header>
      <h2>Compare plays</h2>
      <GoalPicker prefix="Change B" action="Choose comparison goal" list={list} pos={pos} pins={pins}
        choose={key=>select(list.findIndex(e=>e.key===key))}/>
      <button aria-label="Close comparison" onClick={close}><X/></button>
    </header>
    <Second key={item.key} a={clip} item={item} pins={pins}/>
  </dialog>
}

function Second({a,item,pins}:{a:ReplayClip; item:Entry; pins:Pins}){
  const {clip:b,failed}=useClip(item)
  const [automatic,setAutomatic]=useState(false)
  if(failed)return <p role="alert">Cannot open this replay. Choose another goal.</p>
  if(!b)return <p role="status">Loading second goal…</p>
  const x=saved(a,pins),y=saved(b,pins)
  const paired=x!==undefined&&y!==undefined
  const release=!a.watch&&!b.watch
  const align=paired&&!automatic
  const start=overlap(endOf(a),endOf(b),
    align?x:release?a.length:endOf(a),align?y:release?b.length:endOf(b))
  return <>
    <div className="tr-align">
      <span>Aligned at <b>{align?'saved moments':release?'estimated releases':'clip ends · not shot times'}</b></span>
      {paired?<button onClick={()=>setAutomatic(!automatic)}>
        Use {align?release?'estimated releases':'clip ends':'saved moments'}
      </button>:<span>Save both moments to sync by hand.</span>}
    </div>
    <Pair key={String(align)} a={a} b={b} sync={start} savedPair={align}/>
  </>
}

function Pair({a,b,sync,savedPair}:{a:ReplayClip;b:ReplayClip;sync:ReturnType<typeof overlap>;savedPair:boolean}){
  const {startA,startB,zero,end}=sync
  const [at,seek]=useState(savedPair?zero:Math.max(0,zero-20))
  const [session,setSession]=useState<Run|null>(null)
  const [speed,setSpeed]=useState(.5)
  const run=at<end?session:null
  const position=usePlaybackPosition(run,speed,seek,at)
  function jump(n:number){
    setSession(null)
    seek(Math.max(0,Math.min(n,end)))
  }
  function toggle(){
    if(run)return jump(at)
    const from=at===end?Math.max(0,zero-20):at
    seek(from)
    setSession({from,until:end,review:false})
  }
  const outside=(c:ReplayClip,n:number)=>c.spots[Math.min(n,c.length)].some(([x],i)=>x<8&&!c.players[i]?.goalie)
  const full=outside(a,startA+at)||outside(b,startB+at)
  return <>
    <div className="tr-dual">
      <Pane side="A" c={a} at={startA+at} position={startA+position} running={!!run} full={full}/>
      <Pane side="B" c={b} at={startB+at} position={startB+position} running={!!run} full={full}/>
    </div>
    {end===0?<p>Only the saved frames overlap. Switch alignment to play both clips.</p>:
      <footer>
        <div className="tr-align">
          <span>{stamp(-zero)}</span>
          <input type="range" min={0} max={end} value={at} aria-label="Shared timeline"
            aria-valuetext={stamp(at-zero)} onChange={e=>jump(e.target.valueAsNumber)}/>
          <span>{stamp(end-zero)}</span>
        </div>
        <div className="tr-transport">
          <button className="tr-action" onClick={toggle} aria-label={run?'Pause both':'Play both'}>{run?<Pause/>:<Play/>}</button>
          <button onClick={()=>jump(at-1)} disabled={!at} aria-label="Step both back"><StepBack/></button>
          <button onClick={()=>jump(at+1)} disabled={at===end} aria-label="Step both forward"><StepForward/></button>
          <select aria-label="Comparison speed" value={speed} onChange={e=>setSpeed(Number(e.target.value))}>
            {[.25,.5,1,2].map(rate=><option key={rate} value={rate}>{rate}×</option>)}
          </select>
          <button onClick={()=>jump(zero-20)} disabled={!zero}>Lead-up</button>
          <button onClick={()=>jump(zero)}>{a.practice?'Key frame':'Sync point'}</button>
          <output>{stamp(at-zero)}</output>
        </div>
      </footer>}
  </>
}

function Pane({side,c,at,position,running,full}:{
  side:string;c:ReplayClip;at:number;position:number;running:boolean;full:boolean
}){
  const clip=useMemo(()=>c.finish?{...c,spots:c.spots.concat(c.finish)}:c,[c])
  const track=useMemo(()=>timeline(c),[c])
  const scorer=c.players.findIndex(p=>p.id===c.scorer)
  const [inspect,choose]=useState(scorer)
  const target=c.practice?0:c.players.findIndex((p,i)=>p.attack&&!p.goalie&&i!==scorer)
  const m=useMemo(()=>measure(c,Math.min(at,c.length),scorer,target),[c,at,scorer,target])
  const frame=track.frames[at]
  const post=at>c.length
  const who=c.players[inspect]
  const delta=m.scorerGap-Math.min(...m.pressure.map(row=>row.initial))
  const change=(delta>0?'+':'')+delta.toFixed(1)+' ft'
  return <section aria-label={'Play '+side}>
    <h3><b>{side}</b> {c.practice?(side==='A'?'Hold low':'Step into lane'):c.name}
      <span>{c.practice?'Blue #21':c.date+' · P'+c.period+' '+c.clock}</span>
    </h3>
    <BoardView clip={clip} at={at} position={position} running={running} analysis={m} full={full}
      focus={scorer} target={target} inspect={inspect} choose={choose} trails shape={!post} lanes={!!c.practice&&!post}
      handler={frame.kind==='control'?frame.player:null} transitStart={null} traceLane={!!c.practice}/>
    <div className="tr-align">
      <span>{c.practice?'Key frame':c.watch?c.gap?'Partial':'Playback':'Est. release'} · {stamp(at-(c.practice?37:c.length))}{c.watch?' to end':''}</span>
      <span>#{who.number} {who.name}</span>
    </div>
    {!post?<div className="tr-align">
      {c.practice?<span>Lane gap <b>{m.clearance.toFixed(1)} ft</b></span>:
        <span>PK width <b>{m.width.toFixed(1)} ft</b></span>}
      <span>Scorer to nearest PK <b>{m.scorerGap.toFixed(1)} ft</b></span>
    </div>:<div className="tr-align">After release · playback only</div>}
    {!post&&!c.practice&&<div className="tr-align">
      <span>Scorer gap change · last 1 s</span><b>{at<10?'—':change}</b>
    </div>}
  </section>
}
