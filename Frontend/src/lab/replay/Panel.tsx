import { useMemo } from 'react'
import { laneWindow, type Clip, type measure } from './geometry'
import Notes from './Notes'
import { contactFrames, cueNames, type Cue } from './contacts'

type Props={clip:Clip; at:number; analysis:ReturnType<typeof measure>; focus:number; target:number
  cues:Cue[]; slowReview:(frame:number,from?:number)=>void; seek:(frame:number)=>void
  tab:number; setTab:(tab:number)=>void
  children:React.ReactNode
  inspect:number; choose:(i:number)=>void; aim:(i:number)=>void; jump:(n:number)=>void; running:boolean}
const fmt=(n:number|null,u=' ft')=>n===null?'—':n.toFixed(1)+u
const delta=(n:number)=> (n>0?'+':'')+fmt(n)
const tabs=['Movement','Lanes','Coverage','Review','PK read']
export default function Panel({clip,at,analysis:m,focus,target,inspect,choose,aim,jump,running,cues,slowReview,tab,setTab,children,seek}:Props){
  const lane=useMemo(()=>tab===1?laneWindow(clip,focus,target):undefined,[clip,focus,target,tab])
  const label=(i:number)=>'#'+clip.players[i].number+' '+clip.players[i].name
  const row=(name:string,value:string)=><div className="tr-line" key={name}><span>{name}</span><b>{value}</b></div>
  const near=m.pressure[0]
  const mark=clip.players[inspect]
  const gap=m.pressure.find(p=>p.i===inspect)
  const scorer=clip.players.findIndex(p=>p.id===clip.scorer)
  return <aside className="tr-panel">
    <div className="tr-tabs">{tabs.map((t,i)=><button key={t} aria-pressed={tab===i} onClick={()=>setTab(i)}>{t}</button>)}</div>
    <div className="tr-read">
      {children}
      <div hidden={tab>=3}>
        {!running && <label>Study attacker<select value={focus} onChange={e=>choose(+e.target.value)}>
          {m.pp.map(i=><option key={i} value={i}>{label(i)}{i===scorer?' · Scorer':''}</option>)}
        </select></label>}
        {!running && inspect!==focus && <p>{label(inspect)} · {mark.attack?clip.pp:clip.pk} {mark.goalie?'goalie':gap?'· '+fmt(gap.gap)+' to attacker':''}</p>}
        {tab!==1 && <small>{m.elapsed.toFixed(1)} s lookback · Current frame vs earlier position</small>}
      </div>
      {tab===0 && <>
        <h3>Puck travel</h3>
        <div className="tr-pair">{[['North–south',m.puck.ns],['East–west',m.puck.ew]].map(([axis,v])=>
          <div key={axis}>{axis}<strong>{fmt(+v)}</strong></div>)}</div>
        {row('Net toward goal line',delta(m.highLow))}
        {row('Lateral reversals',String(m.puck.reversals))}
        {row('Speed · last 0.1 s',fmt(m.speed,' ft/s'))}
        {row('Speed change rate',fmt(m.accel,' ft/s²'))}
        <small>Travel adds both directions. Speed changes are noisy around touches.</small>
        <h3>Off the puck</h3>
        {row('Selected route',fmt(m.route.travel))}
        {row('Scorer to nearest killer',fmt(m.scorerGap))}
        {row('Selected player to '+label(near.i),fmt(near.gap))}
        {row('Traded depth with',m.exchanges.map(label).join(', ')||'None')}
        <small>Trading depth means swapping who is closer to the goal line. Check the routes before calling a rotation.</small>
      </>}
      {tab===1 && <>
        {!running && <label>Potential receiver<select value={target} onChange={e=>aim(+e.target.value)}>
          {m.lanes.map(l=><option key={l.i} value={l.i}>{label(l.i)}</option>)}
        </select></label>}
        {lane && <section className="tr-lane">
          <h3>{clip.practice?'Same half-second':lane.change>0?'Widest gain in 0.5 s':'No gain over 0.5 s'} · #{clip.players[focus].number} to #{clip.players[target].number}</h3>
          <small>Nearest defender to the white passing line</small>
          <div className="tr-lane-steps">
            {[lane.start,lane.end].map((frame,i)=><button key={frame} onClick={()=>seek(frame)} aria-pressed={frame===at}>
              {((frame-clip.length)/10).toFixed(1)} s<b>{fmt(i?lane.after.ft:lane.before.ft)}</b>
            </button>)}
            <button className="tr-action" onClick={()=>slowReview(lane.end,lane.start)}>Watch ¼×</button>
          </div>
          <p>{label(lane.before.i)} was closest to the line. {lane.after.i===lane.before.i?'Still closest at the end.':label(lane.after.i)+' ended closest.'}</p>
          <small>Keep the line fixed at its starting position: #{clip.players[lane.before.i].number} ends {fmt(lane.original)} away. {lane.fixed.i===lane.before.i?'Still nearest to that line.':'#'+clip.players[lane.fixed.i].number+' is now nearest at '+fmt(lane.fixed.ft)+'.'}</small>
        </section>}
        <h3>Passing options</h3>
        <small>Current gaps vs {m.elapsed.toFixed(1)} s ago. Distances exclude stick reach and cannot confirm a pass.</small>
        <div className="tr-grid"><span>Receiver</span><span>Gap</span><span>Change</span></div>
        {m.lanes.map(l=><button className="tr-grid" key={l.i} aria-pressed={target===l.i} onClick={()=>aim(l.i)}>
          <span>{label(l.i)}</span><span>{fmt(l.gap)}</span><span>{delta(l.change)}</span></button>)}
        {row('Time ≥ 4 ft on selected lane',fmt(m.clearTime,' s'))}
        {row('Clearance change rate',m.elapsed?fmt(m.lanes.find(l=>l.i===target)!.change/m.elapsed,' ft/s'):'—')}
        <small>4 ft is a display reference only. Positive means widening. Dashed lanes appear on pause.</small>
        <h3>Who closed?</h3>
        <small>Gap change to each attacker. Negative means closer. Select a killer to follow both distances.</small>
        <div className="tr-grid"><span>PK skater</span><span>{running?'Attacker':'#'+clip.players[focus].number}</span><span>{running?'Receiver':'#'+clip.players[target].number}</span></div>
        {m.pressure.map(p=><button className="tr-grid" key={p.i} aria-pressed={p.i===inspect} onClick={()=>choose(p.i)}>
          <span>{label(p.i)}</span><span>{delta(p.change)}</span><span>{delta(p.receiver.change)}</span></button>)}
        {gap && !running && <section className="tr-follow">
          <h3>Following {label(inspect)}</h3>
          {row(label(focus),fmt(gap.initial)+' → '+fmt(gap.gap))}
          {row(label(target),fmt(gap.receiver.initial)+' → '+fmt(gap.receiver.gap))}
          <h3>Defender movement alone</h3>
          {row('To '+label(focus),delta(gap.moved))}
          {row('To '+label(target),delta(gap.receiver.moved))}
          <small>Holds both attackers at their earlier spots. The yellow lines show current distances with Lanes on. Neither tells us the assignment.</small>
        </section>}
      </>}
      {tab===2 && <>
        <h3>Penalty kill</h3>
        {row('Width across ice',fmt(m.width))}
        {row('Depth along ice',fmt(m.depth))}
        {row('Mean distance to unit centre',fmt(m.radius))}
        {row('Unit shift across ice',delta(m.center[1]-m.before[1]))}
        {row('Unit shift toward goal line',delta(m.center[0]-m.before[0]))}
        {row('Nearest killer to puck',fmt(m.nearPuck))}
        {row('Gap closed on scorer',fmt(m.closed)+' in '+fmt(m.sincePeak,' s'))}
        <small>From the widest nearest-defender gap in the lookback. The nearest killer can change, or the scorer can move closer. Check before calling it a recovery.</small>
        <h3>Goaltender</h3>
        {row('Depth from goal line',fmt(m.goalieDepth))}
        {row('Lateral travel',fmt(m.lateral))}
        {row('Goalie shift',delta(m.slide))}
        {row('Puck shift',delta(m.cross))}
        {row('Puck angle change at net',fmt(m.angleChange,'°'))}
        <small>Positive shifts go up the diagram. Position does not show pad coverage or sightlines.</small>
        {clip.practice?<small>Scripted practice positions. No NHL footage or tracked shifts.</small>:<>
        <h3>Source check</h3>
        {row('Release vs shot record',fmt(clip.error))}
        {row('Shift source',clip.shiftSource.toUpperCase())}
        <small>{clip.key} · NHL recreation via Zenodo 21608977. Only the last 2 s have the full timing and lineup screen.</small>
        </>}
      </>}
      <div hidden={tab!==3}>
        {tab===3 && <ContactCheck clip={clip} at={at} jump={jump} cues={cues} slowReview={slowReview}/>}
        {import.meta.env.DEV && __TACTICAL__ && !clip.practice && <Notes clip={clip} at={at} jump={jump} running={running}/>}
      </div>
    </div>
  </aside>
}

function ContactCheck({clip,at,cues,jump,slowReview}:Pick<Props,'clip'|'at'|'cues'|'jump'|'slowReview'>){
  const time=(frame:number)=>((frame-clip.length)/10).toFixed(1)+' s'
  const gap=({i,ft}:{i:number;ft:number})=>'#'+clip.players[i].number+' · '+fmt(ft)
  return <section className="tr-contact">
    <h3>Check a touch</h3>
    <small>{clip.practice?'Final 2 s · Scripted movement. Compare proximity with the estimated control timeline.':'Final 2 s · Watch the NHL highlight to tell a one-timer from a tip or a settled puck. Distance alone cannot confirm contact.'}</small>
    {cues.map(c=>{
      const p=clip.players[c.player]
      return <div className="tr-cue" key={c.at}>
        <button aria-pressed={at===c.at} onClick={()=>jump(c.at)}>
          <b>{cueNames[c.kind]} · {time(c.at)}</b>
          <span>Near {p.attack?clip.pp:clip.pk} #{p.number} {p.name}</span>
        </button>
        <button aria-label={'Watch at quarter speed to '+time(c.at)} onClick={()=>slowReview(c.at)}>Watch ¼×</button>
      </div>
    })}
    {!cues.length && <p>No clear cue. Step through the release to check for a missed touch.</p>}
    <h3>Nearest to the puck</h3>
    {at<clip.length-20 ? <button className="tr-action" onClick={()=>jump(clip.length-20)}>Go to final 2 s</button> :
      <>
        <div className="tr-grid"><span>Time</span><span>{clip.pp} PP</span><span>{clip.pk} PK</span></div>
        {contactFrames(clip,at).map(r=><button key={r.frame} className="tr-grid" aria-pressed={r.frame===at}
          onClick={()=>jump(r.frame)}><span>{time(r.frame)}</span><span>{gap(r.pp)}</span><span>{gap(r.pk)}</span></button>)}
      </>}
  </section>
}
