export type XY = [number,number]
export type Summary = {
  watch?:false
  key:string; year:number; id:number; name:string; scorer:number; pp:string; pk:string
  date:string; period:number; clock:string; length:number; ns:number; ew:number
  window:string|null; video:string
}
export type Clip = Summary & {
  practice?:boolean
  players:{name:string; number:number; id:number; attack:boolean; goalie:boolean}[]
  spots:XY[][]; first:number; release:number; error:number; sign:number; shiftSource:string
  finish?:XY[][]
  assists?:{id:number;name:string}[]|null
}
export type WatchSummary = Omit<Summary,'watch'|'window'|'ns'|'ew'> & {watch:true; gap:number}
export type Entry = Summary | WatchSummary
export type WatchClip = WatchSummary & Pick<Clip,'players'|'spots'|'first'> & {
  practice?:never; finish?:never; assists?:never
}
export type Positions = Pick<Clip,'players'|'spots'|'scorer'>

export function checkWatch(c:WatchClip, item:WatchSummary) {
  if(!c.watch || c.key!==item.key || c.id!==item.id || c.year!==item.year || c.scorer!==item.scorer ||
    c.pp!==item.pp || c.pk!==item.pk || c.length!==item.length || c.length<5 || c.spots.length!==c.length+1 ||
    !Number.isInteger(c.gap) || c.gap<0 || c.gap!==item.gap ||
    c.players.length!==11 || new Set(c.players.map(p=>p.id)).size!==11 ||
    !c.players.some(p=>p.id===c.scorer && p.attack && !p.goalie) ||
    c.players.filter(p=>p.attack&&!p.goalie).length!==5 || c.players.filter(p=>!p.attack&&!p.goalie).length!==4 ||
    [true,false].some(side=>c.players.filter(p=>p.goalie&&p.attack===side).length!==1) ||
    c.spots.some((row,k)=>row.length!==12 || row.some(([x,y],i)=>!Number.isFinite(x+y) ||
      Math.abs(x)>101 || Math.abs(y)>43.5 || (k>0 && distance([x,y],c.spots[k-1][i])>(i===11?18.002:6.002)))))
    throw Error('Invalid watch sequence')
  return c
}
export const distance = (a:XY,b:XY) => Math.hypot(a[0]-b[0],a[1]-b[1])
export const average = (values:number[]) => values.reduce((s,x)=>s+x,0)/values.length
const spread = (values:number[]) => Math.max(...values)-Math.min(...values)

export function segmentGap(a:XY,b:XY,p:XY) {
  const x=b[0]-a[0], y=b[1]-a[1]
  const t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1)))
  return distance([a[0]+x*t,a[1]+y*t],p)
}

// Compare a moving passing line with the same line held at its original
// endpoints. A defender's distance from a segment does not include stick reach.
export function laneWindow(c:Pick<Clip,'spots'|'players'|'length'|'practice'>,from:number,to:number){
  const pk=c.players.flatMap((p,i)=>!p.attack&&!p.goalie?[i]:[])
  function closest(line:XY[],defence:XY[]){
    return pk.map(i=>({i,ft:segmentGap(line[from],line[to],defence[i])}))
      .reduce((a,b)=>a.ft<=b.ft?a:b)
  }
  let best
  // Both scripted routes use the identical interval [-1.8, -1.3] s.
  const first=c.length-(c.practice?13:15)
  const last=c.practice?first:c.length
  for(let end=first;end<=last;end++){
    const start=end-5,a=c.spots[start],b=c.spots[end]
    const before=closest(a,a),after=closest(b,b)
    const change=after.ft-before.ft
    if(!best||change>best.change)best={start,end,before,after,change,fixed:closest(a,b),
      original:segmentGap(a[from],a[to],b[before.i])}
  }
  return best
}

function path(frames:XY[][], index:number, start:number, end:number) {
  let ns=0, ew=0, travel=0, reversals=0, dir=0
  for(let j=start+1;j<=end;j++) {
    const a=frames[j-1][index], b=frames[j][index]
    ns+=Math.abs(b[0]-a[0])
    const dy=b[1]-a[1]
    ew+=Math.abs(dy)
    travel+=distance(a,b)
    if(Math.abs(dy)>=1) {
      if(dir && Math.sign(dy)!==dir) reversals++
      dir=Math.sign(dy)
    }
  }
  return {ns,ew,travel,reversals}
}

export function measure(c:Positions, at:number, focus:number, target:number) {
  const rows=c.spots, now=rows[at], start=Math.max(0,at-10), prior=rows[start]
  const pk=c.players.flatMap((p,i)=>!p.attack&&!p.goalie?[i]:[])
  const pp=c.players.flatMap((p,i)=>p.attack&&!p.goalie?[i]:[])
  const goalie=c.players.findIndex(p=>!p.attack&&p.goalie)
  const centers=(row:XY[]): XY=>[average(pk.map(i=>row[i][0])),average(pk.map(i=>row[i][1]))]
  const center=centers(now), before=centers(prior)
  const width=spread(pk.map(i=>now[i][1])), depth=spread(pk.map(i=>now[i][0]))
  const radius=average(pk.map(i=>distance(now[i],center)))
  const scorer=c.players.findIndex(p=>p.id===c.scorer)
  const nearest=rows.slice(start,at+1).map(row=>Math.min(...pk.map(i=>distance(row[i],row[scorer]))))
  const peak=Math.max(...nearest)
  const scorerGap=nearest[nearest.length-1]
  const matchup=(i:number,attacker:number)=>{
    const initial=distance(prior[i],prior[attacker])
    const gap=distance(now[i],now[attacker])
    return {
      initial,gap,change:gap-initial,
      moved:distance(now[i],prior[attacker])-initial
    }
  }
  const pressure=pk.map(i=>({
    i,...matchup(i,focus),receiver:matchup(i,target)
  })).sort((a,b)=>a.gap-b.gap)
  const lane=(row:XY[],to:number)=>Math.min(...pk.map(i=>segmentGap(row[focus],row[to],row[i])))
  const lanes=pp.filter(i=>i!==focus).map(i=>({i, gap:lane(now,i), change:lane(now,i)-lane(prior,i)}))
  const clearance=lanes.find(l=>l.i===target)!.gap
  let since=at
  if(clearance>=4) while(since>0 && lane(rows[since-1],target)>=4) since--
  const speed=(j:number)=>distance(rows[j][11],rows[j-1][11])*10
  const angle=(row:XY[])=>Math.atan2(row[11][1],89-row[11][0])*180/Math.PI
  const turn=Math.abs(angle(now)-angle(prior))
  const exchanges=pp.filter(i=>i!==focus &&
    (now[i][0]-now[focus][0])*(prior[i][0]-prior[focus][0])<0 &&
    Math.min(Math.abs(now[i][0]-now[focus][0]),Math.abs(prior[i][0]-prior[focus][0]))>=1)
  return {
    center,before,width,depth,radius,pressure,lanes,pk,pp,goalie,exchanges,
    scorerGap, closed:peak-scorerGap, sincePeak:(nearest.length-1-nearest.lastIndexOf(peak))/10,
    elapsed:(at-start)/10, clearance, clearTime:(at-since)/10,
    puck:path(rows,11,start,at), route:path(rows,focus,start,at),
    speed:at?speed(at):null,accel:at>=2?(speed(at)-speed(at-1))*10:null,
    goalieDepth:89-now[goalie][0], lateral:path(rows,goalie,start,at).ew,
    angleChange:Math.min(turn,360-turn), slide:now[goalie][1]-prior[goalie][1],
    cross:now[11][1]-prior[11][1], highLow:now[11][0]-prior[11][0],
    nearPuck:Math.min(...pk.map(i=>distance(now[i],now[11])))
  }
}

export type Moment = {
  kind:'defender'|'lane'|'unit'|'goalie'|'puck'|'exchange'
  end:number
  strength:number
  title:string
  detail:string
  defender?:number
}

// Fixed one-second comparisons wholly inside the screened two seconds.
// Retain the largest example per question, not a score or possession label.
export function reviewMoments(c:Clip, focus:number, target:number) {
  const best=new Map<Moment['kind'],Moment>()
  function offer(m:Moment) {
    if(m.strength>(best.get(m.kind)?.strength ?? 0)) best.set(m.kind,m)
  }
  const jersey=(i:number)=>'#'+c.players[i].number
  const ft=(x:number)=>Math.abs(x).toFixed(1)+' ft'
  for(let end=c.length-10; end<=c.length; end++){
    const m=measure(c,end,focus,target)
    for(const p of m.pressure){
      // Require both the actual gaps AND the skater's own displacement to agree.
      const strength=Math.min(-p.change,p.receiver.change,-p.moved,p.receiver.moved)
      if(strength>=2) offer({kind:'defender',end,strength,defender:p.i,
        title:jersey(p.i)+' closed on '+jersey(focus)+' and moved away from '+jersey(target),
        detail:ft(p.change)+' closer to '+jersey(focus)+' · '+ft(p.receiver.change)+' farther from '+jersey(target)+'. Same directions with both attackers held still.'})
    }
    const lane=m.lanes.find(l=>l.i===target)!
    if(lane.change>=2) offer({kind:'lane',end,strength:lane.change,
      title:'More room along the '+jersey(focus)+' → '+jersey(target)+' line',
      detail:'Nearest killer to that line: '+ft(lane.gap-lane.change)+' → '+ft(lane.gap)+'.'})
    const shift=m.center[1]-m.before[1]
    if(Math.abs(shift)>=4){
      const together=m.pk.filter(i=>(c.spots[end][i][1]-c.spots[end-10][i][1])*Math.sign(shift)>=1).length
      offer({kind:'unit',end,strength:Math.abs(shift),
        title:'PK centre shifted '+ft(shift)+' across the ice',
        detail:together+' of 4 killers moved at least 1 ft that way. Unit width ended at '+ft(m.width)+'.'})
    }
    if(Math.abs(m.slide)>=2) offer({kind:'goalie',end,strength:Math.abs(m.slide),
      title:'Goalie shifted '+ft(m.slide)+' laterally',
      detail:'Net lateral puck movement: '+ft(m.cross)+(Math.abs(m.cross)<1?' (under 1 ft).':m.slide*m.cross>0?' in the same direction.':' in the opposite direction.')})
    if(m.puck.travel>=10) offer({kind:'puck',end,strength:m.puck.travel,
      title:'Puck travelled '+ft(m.puck.travel),
      detail:ft(m.puck.ns)+' north–south · '+ft(m.puck.ew)+' east–west. Axis totals include reversals.'})
    for(const i of m.exchanges) {
      const diff=(j:number)=>c.spots[j][i][0]-c.spots[j][focus][0]
      const strength=Math.min(Math.abs(diff(end)),Math.abs(diff(end-10)))
      if(strength>=2) offer({kind:'exchange',end,strength,
        title:jersey(focus)+' and '+jersey(i)+' swapped depth',
        detail:jersey(diff(end)>0?i:focus)+' finished farther toward the end boards. Check the routes before calling a rotation.'})
    }
  }
  return [...best.values()].sort((a,b)=>a.end-b.end)
}

// Compare three equal one-second windows, all inside the screened portion.
// The optional finish is for playback only; don't use it to adjust release.
export function releaseCheck(c:Clip) {
  const end = c.spots.length - 1
  const scorer = c.players.findIndex(p=>p.id===c.scorer)
  const defenders = c.players.flatMap((p,i)=>!p.attack && !p.goalie ? [i] : [])
  const gaps = c.spots.slice(-13).map(row=>{
    const distances = defenders.map(i=>({i, ft:distance(row[i],row[scorer])}))
    return distances.reduce((a,b)=>a.ft<=b.ft ? a : b)
  })
  const windows = [-2,-1,0].map((offset,j)=>{
    const start = gaps[j], finish = gaps[j+10]
    const changed = gaps.slice(j,j+11).some(point=>point.i!==start.i)
    const last = end + offset
    const first = last - 10
    const puck = path(c.spots,11,first,last)
    const gap = finish.ft - start.ft
    return {first,last,offset,start,finish,gap,changed,ns:puck.ns,ew:puck.ew}
  })
  const changes = windows.map(w=>w.gap)
  const min = Math.min(...changes), max = Math.max(...changes)
  const axis = windows.map(w=>w.ew-w.ns)
  return {
    windows, min, max,
    flips:min<0 && max>0,
    // Descriptive sensitivity check, not a calibrated skating threshold.
    strongFlip:min<=-1 && max>=1,
    axisFlips:Math.min(...axis)<0 && Math.max(...axis)>0,
    changed:windows[2].changed
  }
}

export function checkClip(c:Clip, meta:Summary) {
  if (c.key!==meta.key || c.id!==meta.id || c.year!==meta.year || c.scorer!==meta.scorer ||
      c.players.length!==11 || new Set(c.players.map(p=>p.id)).size!==11 ||
      !c.players.some(p=>p.attack && !p.goalie && p.id===c.scorer) ||
      c.players.filter(p=>!p.attack&&!p.goalie).length!==4 ||
      c.players.filter(p=>p.attack&&!p.goalie).length!==5 ||
      c.players.filter(p=>!p.attack&&p.goalie).length!==1 ||
      c.spots.length!==meta.length+1 || c.length!==meta.length || c.length<20 || c.release-c.first!==c.length ||
      c.spots.some(row=>row.length!==12 || row.some(([x,y])=>!Number.isFinite(x+y)||Math.abs(x)>101||Math.abs(y)>43.5)))
    throw Error('Unexpected sequence')
  // A v1 clip has no finish. Only show a v2 extension with a continuous
  // path to the goal mouth and the same number of tracked positions.
  if(c.finish?.length){
    const last=c.finish.at(-1)![11]
    if(c.finish.length>10 || c.finish.some((row,k)=>{
      const prev=k ? c.finish![k-1] : c.spots[c.length]
      return row.length!==12 || row.some(([x,y],i)=>!Number.isFinite(x+y) ||
        Math.abs(x)>101 || Math.abs(y)>43.5 || distance([x,y],prev[i])>(i===11?18.002:6.002))
    }) || last[0]<89 || last[0]>94 || Math.abs(last[1])>3) throw Error('Unexpected finish')
  }
  return c
}
