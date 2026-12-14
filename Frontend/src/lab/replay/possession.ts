import { distance, type Clip } from './geometry.ts'

// Retrospective review only. Never use the scorer or assists to assign control.
// Both teams and goalies compete for proximity; goalie contact is not a carry.
export function possession(c: Pick<Clip,'spots'|'players'>) {
  const proximity=c.spots.map(row=>{
    const nearest=c.players.map((_,i)=>({i,ft:distance(row[i],row[11])}))
      .sort((a,b)=>a.ft-b.ft)
    const {i,ft}=nearest[0]
    const isolated=ft<=5 && nearest[1].ft-ft>=1.5 && !c.players[i].goalie
    return {ft,candidate:isolated?i:null}
  })
  const candidate=proximity.map(p=>p.candidate)
  const frames=candidate.map(():number|null=>null)
  const runs:{player:number;start:number;end:number}[]=[]
  let start=0
  let settled=false
  for(let k=1;k<=candidate.length;k++){
    const i=candidate[start]
    if(i!==null && candidate[k]===i){
      // Test motion relative to the skater, not absolute puck speed.
      const a=c.spots[k-1], b=c.spots[k]
      const drift=(from:typeof a)=>Math.hypot(b[11][0]-from[11][0]-(b[i][0]-from[i][0]),
                                             b[11][1]-from[11][1]-(b[i][1]-from[i][1]))
      if(drift(a)<=2.5){
        // Require at least one settled 0.2 s window, not just a slow fly-by.
        if(k-start>=2 && drift(c.spots[k-2])<=2.5) settled=true
        continue
      }
    }
    if(i!==null && settled){
      frames.fill(i,start,k)
      runs.push({player:i,start,end:k-1})
    }
    start=k
    settled=false
  }
  return {frames,runs,proximity}
}
