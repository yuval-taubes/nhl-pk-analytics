import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { checkWatch } from '../src/lab/replay/geometry.ts'
import { join } from 'node:path'
import { checkClip, distance, measure, releaseCheck, reviewMoments, segmentGap } from '../src/lab/replay/geometry.ts'
import { possession } from '../src/lab/replay/possession.ts'
import { reviewMotion } from '../src/lab/replay/reviewMotion.ts'
import { bounds, timeline, transitRead } from '../src/lab/replay/timeline.ts'
import { contactFrames } from '../src/lab/replay/contacts.ts'
import { practice } from '../src/lab/replay/practice.ts'
import { laneWindow } from '../src/lab/replay/geometry.ts'
import { reaction, reactionWindows } from '../src/lab/replay/reaction.ts'

import { advance, displayRow, overlap } from '../src/lab/replay/playback.ts'

assert.equal(distance([1,1],[4,5]),5)
assert.deepEqual(overlap(100,65,80,60),{startA:20,startB:0,zero:60,end:65})
assert.deepEqual(overlap(22,105,22,105),{startA:0,startB:83,zero:22,end:22})
assert.deepEqual(overlap(15,33,0,33),{startA:0,startB:33,zero:0,end:0})
const motionRows=[[[1,4],[0,-3]],[[5,2],[10,7]],[[3,0],[0,0]]]
assert.deepEqual(displayRow(motionRows,0.25),[[2,3.5],[2.5,-.5]])
assert.deepEqual(displayRow(motionRows,1.5),[[4,1],[5,3.5]])
assert.equal(displayRow(motionRows,1),motionRows[1])
assert.equal(displayRow(motionRows,2),motionRows[2])
assert.equal(advance(0,50,1,10),.5)
assert.equal(advance(.5,200,.25,10),1)
assert.equal(advance(2,500,.5,10),4.5)
assert.equal(advance(9,350,1,10),10)
const drills=[practice(false),practice(true)]
for(const clip of drills)checkClip(clip,clip)
assert.deepEqual(drills[0].spots.map(r=>r.filter((_,i)=>i!==8)),drills[1].spots.map(r=>r.filter((_,i)=>i!==8)))
assert.deepEqual(drills.map(c=>{
  const w=laneWindow(c,0,1)
  return [w.start,w.end,w.before.ft.toFixed(1),w.after.ft.toFixed(1),c.players[w.after.i].number]
}),[[32,37,'0.7','6.8',8],[32,37,'0.7','3.2',21]])
assert.equal(segmentGap([0,0],[4,0],[3,2]),2)
assert.equal(segmentGap([0,0],[4,0],[7,4]),5)
assert.equal(segmentGap([1,1],[1,1],[4,5]),5)
const fixture = {
  players:Array.from({length:11},(_,id)=>({id,attack:id<5||id===9,goalie:id>=9})),scorer:0,
  spots:Array.from({length:21},(_,j)=>[
    [0,0],[10,0],[5,5],[2,8],[3,9],
    [0,10-Math.abs(10-j)/2],[20,10],[20,-10],[20,20],
    [-88,0],[87,0],[j,j<=10?2*j:40-2*j]
  ])
}
const end=measure(fixture,20,0,1)
assert.equal(end.clearTime,2)
assert.equal(end.closed,5)
assert.equal(end.sincePeak,1)
assert.equal(end.goalieDepth,2)
assert.equal(end.puck.ns,10)
assert.equal(end.puck.ew,20)
assert.equal(measure(fixture,15,0,1).puck.reversals,1)
assert.equal(measure(fixture,0,0,1).speed,null)
fixture.spots[19][5]=[2,1]
assert.equal(measure(fixture,20,0,1).clearTime,0)
const timing=structuredClone(fixture)
for (const row of timing.spots) row[5]=[5,0]
timing.spots[18][5]=[7,0]
timing.spots[20][5]=[3,0]
timing.spots[12][6]=[1,0]
const check=releaseCheck(timing)
assert.deepEqual(check.windows.map(w=>w.gap),[2,0,-2])
assert.ok(check.strongFlip && check.flips && check.changed)
assert.equal(check.windows[2].start.i,check.windows[2].finish.i)
const mirror=structuredClone(timing)
mirror.spots=timing.spots.map(row=>row.map(([x,y])=>[-x,-y]))
assert.deepEqual(releaseCheck(mirror),check)
timing.spots[18][5]=[5.1,0]
assert.equal(releaseCheck(timing).strongFlip,false)
timing.spots[18][5]=[5,0]
assert.equal(releaseCheck(timing).flips,false)
const pair=measure(timing,20,0,1).pressure.find(p=>p.i===5)
assert.equal(pair.change,-2)
assert.equal(pair.receiver.change,2)
assert.equal(pair.receiver.moved,2)
timing.spots[20][1]=[6,0]
const moving=measure(timing,20,0,1).pressure.find(p=>p.i===5)
assert.equal(moving.receiver.change,-2)
assert.equal(moving.receiver.moved,2)
const sequence=structuredClone(fixture)
sequence.length=20
sequence.players.forEach(p=>{p.number=p.id})
sequence.spots=sequence.spots.map(()=>structuredClone(fixture.spots[0]))
sequence.spots.forEach(row=>{row[5]=[7,0]})
assert.deepEqual(reviewMoments(sequence,0,1),[])
sequence.spots[20][5]=[3,0]
const marks=reviewMoments(sequence,0,1)
assert.deepEqual(marks.map(m=>[m.kind,m.end,m.defender]),[['defender',20,5]])
sequence.spots[20][1]=[5,0]
assert.ok(!reviewMoments(sequence,0,1).some(m=>m.kind==='defender'))
sequence.spots[20][5]=[7,0]
sequence.spots[20][0]=[4,0]
sequence.spots[20][1]=[15,0]
assert.ok(!reviewMoments(sequence,0,1).some(m=>m.kind==='defender'))
// Two-frame fly-bys and fast relative movement are not carries.
const sample=(xs,other=20)=>possession({players:fixture.players,spots:xs.map(x=>[
  [0,0],[other,0],...Array(9).fill([50,20]),[x,0]
])})
assert.deepEqual(sample([1,2]).runs,[])
assert.deepEqual(sample([-4,0,4]).runs,[])
assert.deepEqual(sample([-3,-1,1,3]).runs,[])
assert.deepEqual(sample([1,1,1],2).runs,[])
assert.deepEqual(sample([1,2,2,8,19,18,18]).frames,[0,0,0,null,1,1,1])
assert.deepEqual(sample([1,1,1,8,1,1,1]).runs.map(r=>r.start),[0,4])
const travel={spots:[[0,0],[3,4],[-3,8]].map(p=>[...Array(11).fill([20,20]),p])}
assert.equal(transitRead(travel,1,1),'4.0 ft across · 3.0 ft toward goal line')
assert.equal(transitRead(travel,1,2),'8.0 ft across · 3.0 ft back up ice')
assert.deepEqual(timeline({...travel,players:fixture.players}).runs,[])
// A straight fly-by is not a turn; an approach without an outgoing leg is
// not a one-timer. A second skater or goalie can prevent a clean approach.
const contact=(path,other=[30,30])=>({players:fixture.players,
  spots:path.map(p=>[[0,0],other,...Array(9).fill([50,20]),p])})
const arrival=contact([[-12,0],[-8,0],[-3,0]])
assert.deepEqual(timeline(arrival).cues,[{kind:'arrival',at:2,player:0}])
assert.deepEqual(timeline({...arrival,finish:arrival.spots}).cues,timeline(arrival).cues)
assert.deepEqual(timeline(contact([[-12,0],[-8,0],[-3,0]],[-3,3])).cues,[])
assert.deepEqual(timeline(contact([[-12,0],[-8,0],[-1,0],[7,0]])).cues,[])
assert.deepEqual(timeline(contact([[-12,0],[-8,0],[-1,0],[-1,7]])).cues,[{kind:'turn',at:2,player:0}])
assert.deepEqual(timeline(contact([[-8,0],[-3,0],[-2,0],[-1,0]])).cues,[{kind:'settle',at:1,player:0}])
const example={...fixture,length:20}
const comparison=(from,to,at=10,until=5)=>reactionWindows(example,
  [{player:from,start:0,end:until},{player:to,start:at,end:at+2}])
assert.equal(comparison(0,1).length,2)
assert.equal(comparison(0,0).length,1)
assert.equal(comparison(0,5).length,1)
assert.equal(comparison(5,0).length,1)
assert.equal(comparison(0,1,15,4).length,1)
assert.equal(comparison(0,1,16,10).length,1)
const shift=structuredClone(example)
for(const row of shift.spots){
  row[0]=[0,0];row[5]=[2,0];row[6]=[9,0];row[11]=[10,0]
}
shift.spots[15][0]=[8,0]
shift.spots[15][5]=[7,0]
shift.spots[15][6]=[3,0]
const change=reaction(shift,comparison(0,1)[0],0)
assert.deepEqual([change.initial.i,change.final.i,change.live.i],[5,6,5])
assert.equal(change.initial.closed,5)
assert.equal(change.initial.space,5)
assert.equal(change.live.gap,1)
assert.equal(change.drift,8)
console.log('Synthetic geometry and possession OK')
const dir = process.argv[2]
if (dir) audit(dir)

function audit(root) {
  const read = name=>JSON.parse(readFileSync(join(root,name+'.json'),'utf8'))
  const items=read('index')
  assert.equal(new Set(items.map(c=>c.key)).size,1832)
  assert.equal(new Set(items.map(c=>c.year+'-'+c.id)).size,1832)
  assert.equal(items.length,1832)
  if(existsSync(join(root,'watch','index.json'))){
    const extra=read('watch/index')
    const all=[...items,...extra]
    assert.equal(new Set(all.map(c=>c.key)).size,all.length)
    assert.equal(new Set(all.map(c=>c.year+'-'+c.id)).size,all.length)
    assert.equal(all.filter(c=>c.pp==='EDM'&&c.year===2025).length,63)
    for(const entry of extra){
      const c=checkWatch(read('watch/'+entry.key),entry)
      assert.equal(c.ns,undefined)
      assert.equal(c.finish,undefined)
      assert.equal(timeline(c).frames.length,c.length+1)
      const scorer=c.players.findIndex(p=>p.id===c.scorer)
      const target=c.players.findIndex((p,i)=>p.attack&&!p.goalie&&i!==scorer)
      assert.ok(Number.isFinite(measure(c,c.length,scorer,target).nearPuck))
    }
    console.log(extra.length,'additional clips verified separately')
  }
  assert.deepEqual([2023,2024,2025].map(y=>items.filter(c=>c.year===y).length),[664,575,593])
  assert.equal(items.filter(c=>c.window).length,809)
  assert.equal(items.filter(c=>c.length>20).length,1826)
  let frames=0
  const checks=[]
  const counts={}
  const edm={}
  let control=0,finish=0
  // Descriptive only: the credited scorer need not control a tip or rebound.
  const nearRelease=[-2,-1,0].map(frame=>({frame,scorer:0,otherPP:0,pk:0,unassigned:0}))
  let releaseChanged=0
  const cues={}, cueClips={}
  let reads=0,events=0,swaps=0,edmReads=0
  for(const meta of items){
    assert.match(meta.key,/^\d{10}-\d+$/)
    const c=checkClip(read(meta.key),meta)
    const display=c.spots.concat(c.finish??[])
    for(let i=0;i<display.length;i++)assert.equal(displayRow(display,i),display[i])
    if(c.finish?.length){
      const mid=displayRow(display,c.length+.5)[11]
      assert.ok(Math.abs(distance(mid,c.spots[c.length][11])-distance(mid,c.finish[0][11]))<1e-6)
    }
    const track=possession(c)
    const motion=reviewMotion(c)
    const bar=timeline(c)
    const pp=c.players.flatMap((p,i)=>p.attack&&!p.goalie?[i]:[])
    for(const [index,from] of pp.entries())for(const to of pp.slice(index+1)){
      const w=laneWindow(c,from,to)
      assert.ok(w.start>=c.length-20 && w.end<=c.length && w.end-w.start===5)
      assert.ok(Number.isFinite(w.change) && w.fixed.ft<=w.original)
    }
    const windows=reactionWindows(c,bar.runs)
    assert.equal(windows.at(-1).end,c.length)
    if(windows.length>1){
      reads++
      if(c.pp==='EDM'&&c.year===2025)edmReads++
    }
    for(const w of windows){
      assert.ok(w.start>=c.length-20 && w.end<=c.length)
      assert.deepEqual([w.end-w.middle,w.middle-w.start],[5,5])
      const r=reaction(c,w,c.players.findIndex(p=>p.id===c.scorer))
      assert.equal(r.defenders.length,4)
      assert.ok(r.defenders.every(d=>!c.players[d.i].goalie&&!c.players[d.i].attack&&Number.isFinite(d.closed+d.space)))
      if(w.to!==undefined){
        assert.notEqual(w.from,w.to)
        assert.equal(track.frames[w.middle],w.to)
        events++
        if(r.final.i!==r.initial.i)swaps++
      }
      if(c.year===2025 && c.id===205850130 && w.to!==undefined){
        assert.equal(w.middle,77)
        assert.equal(c.players[r.initial.i].number,11)
        assert.deepEqual([r.initial.before,r.final.after,r.live.gap].map(n=>n.toFixed(1)),['5.1','9.5','3.3'])
      }
    }
    for(const cue of bar.cues){
      assert.ok(cue.at>c.length-20 && cue.at<=c.length)
      assert.ok(!c.players[cue.player].goalie)
      assert.equal(bar.frames[cue.at].kind,cue.kind==='settle'?'control':'unknown')
      const rows=contactFrames(c,cue.at)
      assert.equal(rows.length,3)
      assert.ok(rows.some(r=>r.frame===cue.at))
      for(const r of rows){
        assert.ok(r.frame>=c.length-20 && r.frame<=c.length)
        assert.ok(c.players[r.pp.i].attack && !c.players[r.pk.i].attack)
      }
    }
    assert.deepEqual(bar.runs,track.runs)
    const last=c.length+(c.finish?.length??0)
    assert.equal(bar.frames.length,last+1)
    let edge=0
    for(const s of bar.spans){
      const b=bounds(s,last)
      assert.ok(Math.abs(edge-b.left)<1e-8 && b.width>0)
      edge=b.left+b.width
      for(let j=s.start;j<=s.end;j++){
        assert.equal(bar.frames[j],s)
        const kind=motion[j]?.kind
        assert.equal(s.kind,j>c.length?'finish':kind==='control'||kind==='transit'?kind:'unknown')
        if(s.kind==='control')assert.equal(s.player,track.frames[j])
        if(s.kind==='transit')assert.ok(!transitRead(c,s.start,j).includes('NaN'))
      }
    }
    assert.ok(Math.abs(edge-100)<1e-8)
    if(c.year===2025 && c.id===205850130){
      assert.deepEqual(bar.transits.map(t=>[t.start,t.end]),[[52,58],[72,75]])
      assert.equal(bar.frames[c.length].kind,'unknown')
      assert.equal(bar.cues.at(-1).kind,'arrival')
      const [prior,now]=contactFrames(c,c.length).slice(-2)
      assert.equal(c.players[prior.pk.i].number,7)
      assert.equal(prior.pk.ft.toFixed(1),'2.0')
      assert.equal(c.players[now.pp.i].number,29)
      assert.equal(now.pp.ft.toFixed(1),'2.5')
    }
    assert.deepEqual(motion.map(m=>m.kind==='control'?m.player:null),track.frames)
    for(const [j,m] of motion.entries()){
      cues[m.kind]=(cues[m.kind]??0)+1
      if('player' in m) assert.ok(!c.players[m.player].goalie)
      if(m.kind==='arrival') assert.equal(j,c.length)
      if(['possible-touch','transit'].includes(m.kind)) assert.ok(j>0 && j<c.length)
    }
    for(const k of new Set(motion.map(m=>m.kind))) cueClips[k]=(cueClips[k]??0)+1
    if(c.year===2025 && c.id===205850267)assert.equal(track.frames.at(-21),null)
    if(c.finish?.length)finish++
    assert.equal(track.frames.length,c.length+1)
    control+=track.frames.filter(i=>i!==null).length
    for(const r of track.runs){
      assert.ok(r.end-r.start>=2 && !c.players[r.player].goalie)
      assert.ok(track.frames.slice(r.start,r.end+1).every(i=>i===r.player))
    }
    const test=releaseCheck(c)
    checks.push({...meta,...test})
    const focus=c.players.findIndex(p=>p.id===c.scorer)
    for(const counts of nearRelease){
      const holder=track.frames[c.length+counts.frame]
      const group=holder===null?'unassigned':holder===focus?'scorer':c.players[holder].attack?'otherPP':'pk'
      counts[group]++
    }
    if(new Set(track.frames.slice(-3)).size>1) releaseChanged++
    const target=c.players.findIndex((p,i)=>i!==focus && p.attack&&!p.goalie)
    const moments=reviewMoments(c,focus,target)
    assert.equal(new Set(moments.map(m=>m.kind)).size,moments.length)
    for(const [i,m] of moments.entries()){
      assert.ok(m.end>=c.length-10 && m.end<=c.length && (!i||m.end>=moments[i-1].end))
      assert.ok(Number.isFinite(m.strength)&&m.strength>0)
      counts[m.kind]=(counts[m.kind]||0)+1
    }
    if(c.year===2025 && c.pp==='EDM'){
      const mc=c.players.findIndex(p=>p.attack && p.number===97)
      const drai=c.players.findIndex(p=>p.attack && p.number===29)
      if(mc>=0 && drai>=0){
        const pair=reviewMoments(c,mc,drai)
        edm.clips=(edm.clips||0)+1
        for(const m of pair) edm[m.kind]=(edm[m.kind]||0)+1
        if(c.id===205850114) assert.ok(!pair.some(m=>m.kind==='defender'))
        if(c.id===205850130) assert.equal(pair.find(m=>m.kind==='defender')?.end,c.length-1)
      }
    }
    for(let i=0;i<c.spots.length;i++){
      const m=measure(c,i,focus,target)
      if(i>=c.length-2){
        const w=test.windows[i-c.length+2]
        assert.equal(m.scorerGap,w.finish.ft)
        assert.equal(m.puck.ns,w.ns)
        assert.equal(m.puck.ew,w.ew)
        assert.equal(w.first,i-10)
      }
      assert.ok([m.radius,m.width,m.depth,m.scorerGap,m.closed,m.angleChange,m.clearance,m.clearTime,m.puck.ns,m.puck.ew].every(Number.isFinite))
      assert.ok(m.closed>=0 && m.sincePeak<=1 && m.clearTime<=i/10 && m.angleChange<=180)
      frames++
    }
    for(const [axis,key] of ['ns','ew'].entries()){
      const path=c.spots.slice(-21).map(row=>row[11][axis])
      const travel=path.slice(1).reduce((sum,v,i)=>sum+Math.abs(v-path[i]),0)
      assert.ok(Math.abs(travel-meta[key])<.051)
    }
    if(c.year===2025 && c.id===205850130){
      assert.deepEqual(track.runs.map(r=>c.players[r.player].number),[2,29,97])
      assert.equal(track.frames.at(-2),null) // Bahl near the puck, no sustained control
      if(c.finish){
        assert.equal(c.finish.length,5)
        assert.deepEqual(c.assists.map(a=>a.name),['McDavid','Bouchard'])
        assert.throws(()=>checkClip({...c,finish:[c.spots[0]]},meta))
      }
      const source=c.players.findIndex(p=>p.number===97 && p.attack)
      const gaps=[15,5,0].map(offset=>measure(c,c.length-offset,source,focus).clearance)
      console.log('EDM P2 lane gaps',gaps)
      assert.ok(gaps[0]<1 && gaps[1]>5 && gaps[2]<2)
      assert.throws(()=>checkClip({...c,players:c.players.slice(1)},meta))
    }
  }
  console.log(items.length,'clips,',frames,'frames OK')
  console.log('PK reaction: clips, windows, changes in nearest to scorer start, EDM clips',reads,events,swaps,edmReads)
  console.log('Estimated control frames',control,'clips with finish',finish)
  console.log('Exploratory motion frames',cues,'clips with cue',cueClips)
  console.log('Estimated control near release (not accuracy)',nearRelease,'clips with any change',releaseChanged)
  console.log('Timeline default pair',counts,'EDM 97 to 29',edm)
  assert.deepEqual(['flips','strongFlip','changed','axisFlips'].map(key=>checks.filter(c=>c[key]).length),[208,35,676,206])
  assert.ok(checks.every(c=>!c.strongFlip || c.flips))
  // Calgary: test timing sensitivity independently for the two goals.
  // Positive offsets are display-only finish frames, never model inputs.
  const [p1,p2]=[512,548].map(id=>{
    const c=read('2025020585-'+id)
    const rows=c.spots.concat(c.finish)
    const pk=c.players.flatMap((p,i)=>!p.attack&&!p.goalie?[i]:[])
    const scorer=c.players.findIndex(p=>p.id===c.scorer)
    const sample=offset=>{
      const row=rows[c.length+offset]
      const ys=pk.map(i=>row[i][1])
      return {width:Math.max(...ys)-Math.min(...ys),gap:Math.min(...pk.map(i=>distance(row[i],row[scorer])))}
    }
    return sample
  })
  for(const t of [-2,-1,0]){
    assert.ok(p1(t).gap<p1(t-10).gap && p2(t).gap>p2(t-10).gap)
  }
  for(const a of [-2,-1,0,1,2])for(const b of [-2,-1,0,1,2]){
    assert.ok(p1(a).gap>p2(b).gap && p1(a).width<p2(b).width)
  }
  assert.deepEqual([p1,p2].map(s=>[s(-1).gap.toFixed(1),s(-1).width.toFixed(1)]),[['14.3','12.4'],['7.5','19.5']])
  const first=checks.find(c=>c.year===2025&&c.id===205850114)
  assert.equal(first.changed,true)
  assert.equal(first.windows[2].gap.toFixed(2),'-8.07')
  for(const group of [checks,...['pp','pk'].map(side=>checks.filter(c=>c.year===2025&&c[side]==='EDM'))]){
    console.log(group.length,Object.fromEntries(['flips','strongFlip','changed','axisFlips'].map(key=>[key,group.filter(c=>c[key]).length])))
    if(group!==checks) for(const c of group.filter(c=>c.strongFlip||c.date==='2025-12-23')){
      console.log(c.name,c.date,c.id,c.windows.map(w=>w.gap.toFixed(2)),c.changed,c.axisFlips)
    }
  }
  for(const role of ['pp','pk']){
    const rows=items.filter(c=>c.year===2025 && c[role]==='EDM')
    assert.equal(rows.length,role==='pp'?27:15)
    const median=k=>rows.map(c=>c[k]).sort((a,b)=>a-b)[Math.floor(rows.length/2)]
    console.log(role,rows.length,'games',new Set(rows.map(c=>c.key.split('-')[0])).size,'NS',median('ns'),'EW',median('ew'),'EW>NS',rows.filter(c=>c.ew>c.ns).length)
  }
}
