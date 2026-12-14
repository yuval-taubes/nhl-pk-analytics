import { distance, type Clip } from './geometry.ts'
import type { reviewMotion } from './reviewMotion.ts'

export const cueNames={
  arrival:'Arrival at release',
  turn:'Sharp turn',
  settle:'Puck settles',
}
export type Cue={kind:keyof typeof cueNames; at:number; player:number}
type Window=Pick<Clip,'spots'|'players'>

// Film prompts only. Work inside the screened two seconds. Never consult
// credits, the finish or an inferred pass to choose a player.
export function contactCues(c:Window,motion:ReturnType<typeof reviewMotion>){
  const cues:Cue[]=[]
  const first=Math.max(0,c.spots.length-21)
  for(let j=first+1;j<motion.length;j++){
    const m=motion[j]
    if(m.kind==='possible-touch' || m.kind==='arrival'){
      if(j===first+1 && m.kind==='possible-touch')continue
      cues.push({kind:m.kind==='arrival'?'arrival':'turn',at:j,player:m.player})
    }else if(m.kind==='control' && j+2<motion.length){
      const i=m.player
      // Require a fast approach from outside the control radius followed
      // by three control samples. Do not infer an origin or a completed pass.
      const a=c.spots[j-1], b=c.spots[j]
      if(distance(a[11],a[i])<=5 || distance(a[11],a[i])-distance(b[11],b[i])<1.5 ||
         distance(a[11],b[11])<1.5) continue
      if([1,2].every(k=>{
        const next=motion[j+k]
        return next.kind==='control' && next.player===i
      }))cues.push({kind:'settle',at:j,player:i})
    }
  }
  return cues
}

// Show the nearest player of each side (goalies included), not a contact label.
export function contactFrames(c:Window,at:number){
  const last=c.spots.length-1
  const start=Math.max(0,last-20,Math.min(at-1,last-2))
  return c.spots.slice(start,start+3).map((row,j)=>{
    const nearest=(attack:boolean)=>{
      const players=c.players.flatMap((p,i)=>p.attack===attack?[{i,ft:distance(row[11],row[i])}]:[])
      return players.reduce((best,p)=>p.ft<best.ft?p:best)
    }
    return {frame:start+j,pp:nearest(true),pk:nearest(false)}
  })
}
