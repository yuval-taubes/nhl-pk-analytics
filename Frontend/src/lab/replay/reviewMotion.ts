// Exploratory only: derived from 2D motion, not verified touches or passes.
// No scorer, assist, event or playback-only finish is used.
import { distance, type Clip, type XY } from './geometry.ts'
import { possession } from './possession.ts'

type Motion =
  | {kind:'control'; player:number}
  | {kind:'transit'|'unknown'}
  | {kind:'possible-touch'|'arrival'; player:number}

const delta = (a:XY,b:XY):XY => [b[0]-a[0], b[1]-a[1]]
const dot = (a:XY,b:XY) => a[0]*b[0]+a[1]*b[1]
const norm = (a:XY) => Math.hypot(...a)

export function reviewMotion(c:Pick<Clip,'players'|'spots'>, track=possession(c)):Motion[] {
  const {frames,proximity:nearest} = track
  const puck = c.spots.map(row=>row[11])
  const steps = puck.slice(1).map((p,i)=>delta(puck[i],p))
  return frames.map((player,j):Motion=>{
    if(player!==null) return {kind:'control',player}
    const before=steps[j-1], after=steps[j]
    const {ft,candidate}=nearest[j]
    if(!before) return {kind:'unknown'}
    // Allow only isolated one- or two-sample windows, never a carry boundary.
    if(candidate!==null && norm(before)>=1.5){
      const near = (k:number)=>nearest[k]?.candidate===candidate
      const short = !near(j-2) && !near(j+2) && !(near(j-1) && near(j+1))
      const incoming = distance(c.spots[j-1][candidate],puck[j-1])-ft>=1
      if(short && incoming){
        // No outgoing leg at the right edge. Arrival alone cannot verify contact.
        if(!after) return {kind:'arrival',player:candidate}
        const outgoing = distance(c.spots[j+1][candidate],puck[j+1])-ft>=1
        if(outgoing && norm(after)>=1.5 && dot(before,after)<=0.5*norm(before)*norm(after)){
          return {kind:'possible-touch',player:candidate}
        }
      }
    }
    // A straight flight through traffic is deliberately left unresolved.
    if(after && ft>5 && norm(before)>=1.5 && norm(after)>=1.5 &&
       dot(before,after)>=0.94*norm(before)*norm(after)) return {kind:'transit'}
    return {kind:'unknown'}
  })
}
