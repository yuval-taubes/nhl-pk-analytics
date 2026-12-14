import { distance, type Clip } from './geometry.ts'
import type { timeline } from './timeline.ts'

export type WindowRead={start:number; middle:number; end:number; from?:number; to?:number}
type Players=Pick<Clip,'players'|'length'>

// The event is the first sample of a new stretch of likely PP control.
// Do not turn quick-touch prompts, unknown stretches or a PK carry into a pass.
export function reactionWindows(c:Players,runs:ReturnType<typeof timeline>['runs']){
  const windows:WindowRead[]=[]
  for(let i=1;i<runs.length;i++){
    const prev=runs[i-1], next=runs[i], middle=next.start
    if(middle<c.length-15 || middle>c.length-5 || middle-prev.end>10 ||
       prev.player===next.player || !c.players[prev.player].attack || !c.players[next.player].attack)continue
    windows.push({start:middle-5,middle,end:middle+5,from:prev.player,to:next.player})
  }
  // Always offer a comparison unconditioned on the control heuristic.
  windows.push({start:c.length-10,middle:c.length-5,end:c.length})
  return windows
}

export function reaction(c:Pick<Clip,'players'|'spots'>,window:WindowRead,attacker:number){
  const a=c.spots[window.start], mid=c.spots[window.middle], b=c.spots[window.end]
  const spot=a[attacker], puck=mid[11]
  const defenders=c.players.flatMap((p,i)=>{
    if(p.goalie||p.attack)return []
    const before=distance(a[i],spot), after=distance(b[i],spot)
    return [{i,before,after,space:after-before,
      beforePuck:distance(a[i],puck),midPuck:distance(mid[i],puck),afterPuck:distance(b[i],puck),
      closed:distance(a[i],puck)-distance(b[i],puck),
      gap:distance(b[i],b[attacker])}]
  }).sort((x,y)=>y.closed-x.closed)
  const nearest=(key:'before'|'after'|'gap')=>defenders.reduce((u,v)=>u[key]<=v[key]?u:v)
  return {window,attacker,spot,puck,defenders,initial:nearest('before'),final:nearest('after'),
    live:nearest('gap'),drift:distance(spot,b[attacker])}
}
export type Reaction=ReturnType<typeof reaction>
