import type { Clip } from './geometry'
import type { Reaction, WindowRead } from './reaction'

type Props={
  clip:Clip; at:number; read:Reaction; windows:WindowRead[]; inspect:number
  selectWindow:(n:number)=>void; choose:(i:number)=>void
  seek:(at:number)=>void; watch:()=>void
}

const ft=(v:number)=>v.toFixed(1)+' ft'
const direction=(n:number)=>Math.abs(n)<.05?'Same':ft(Math.abs(n))+(n>0?' closer':' farther')
export default function ReactionPanel({clip:c,at,read:r,windows,inspect,selectWindow,choose,seek,watch}:Props){
  const {window:w,initial,final,live,defenders,attacker}=r
  const time=(n:number)=>((n-c.length)/10).toFixed(1)+' s'
  const name=(i:number)=>'#'+c.players[i].number+' '+c.players[i].name
  const selected=defenders.find(d=>d.i===inspect)??initial
  const support=defenders.filter(d=>d.i!==initial.i).sort((a,b)=>a.after-b.after)[0]
  const frames=[w.start,w.middle,w.end]
  return <section className="tr-reaction">
    <label>PK reaction<select aria-label="Reaction window" value={windows.indexOf(w)} onChange={e=>selectWindow(+e.target.value)}>
      {windows.map((v,i)=><option key={i} value={i}>{v.from===undefined||v.to===undefined?'Final second · fixed window':
        time(v.middle)+' · #'+c.players[v.from].number+' → #'+c.players[v.to].number}</option>)}
    </select></label>
    <small>{w.from!==undefined && w.to!==undefined?<><b>{name(w.from)} → {name(w.to)}</b><br/>Estimated control change, not a confirmed pass.</>:
      windows.length===1?'No qualifying change of control. Comparing the final second.':'Fixed comparison, independent of control.'}</small>
    <div className="tr-rx-steps">
      {frames.map((n,i)=><button key={n} aria-pressed={at===n} onClick={()=>seek(n)}>
        {['Before','Middle','After'][i]}<span>{time(n)}</span></button>)}
      <button className="tr-action" onClick={watch}>Watch ¼×</button>
    </div>
    <label>Track the space around<select value={attacker} onChange={e=>choose(+e.target.value)}>
      {c.players.map((p,i)=>p.attack&&!p.goalie?<option key={i} value={i}>{name(i)}</option>:null)}
    </select></label>
    <h3>Who moved where?</h3>
    <small>Compare distances to two fixed points: <b className="tr-puck-ref">puck at {time(w.middle)}</b> and <b className="tr-spot-ref">#{c.players[attacker].number}’s starting spot</b>. Select a killer to trace his route.</small>
    {(at<w.start||at>w.end) && <small className="tr-caution">Outside this window. Choose Middle to see the markers.</small>}
    <div className="tr-grid"><span>{c.pk} PK</span><span>Puck</span><span>Spot</span></div>
    {defenders.map(d=><button className="tr-grid" key={d.i} aria-pressed={d.i===selected.i} onClick={()=>choose(d.i)}>
      <span>{name(d.i)}</span><span>{direction(d.closed)}</span><span>{direction(-d.space)}</span>
    </button>)}
    <p><b>{name(selected.i)}</b> to the puck point: {[selected.beforePuck,selected.midPuck,selected.afterPuck].map(ft).join(' → ')}.</p>
    <h3>Who was closest to the spot?</h3>
    <p><b>Nearest gap: {ft(initial.before)} → {ft(final.after)}</b></p>
    <p>{name(initial.i)} started {ft(initial.before)} away and ended {ft(initial.after)} away.
      {' '}{final.i===initial.i?'Still nearest. Next closest: ': 'Now nearest: '}{name(support.i)} ({ft(support.before)} → {ft(support.after)}).</p>
    <p><b>{c.players[attacker].name}</b> ended {ft(r.drift)} from that spot. Closest to him then: {name(live.i)}, {ft(live.gap)} away.</p>
    <small>One-second comparison. A closer teammate does not prove a coverage switch or a defensive mistake.</small>
  </section>
}
