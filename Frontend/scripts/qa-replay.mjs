import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { checkClip, distance, measure, releaseCheck, reviewMoments, segmentGap } from '../src/lab/replay/geometry.ts'

assert.equal(distance([1,1],[4,5]),5)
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
console.log('Synthetic geometry OK')
const dir = process.argv[2]
if (dir) audit(dir)

function audit(root) {
  const read = name=>JSON.parse(readFileSync(join(root,name+'.json'),'utf8'))
  const items=read('index')
  assert.equal(new Set(items.map(c=>c.key)).size,1832)
  assert.equal(new Set(items.map(c=>c.year+'-'+c.id)).size,1832)
  assert.equal(items.length,1832)
  assert.deepEqual([2023,2024,2025].map(y=>items.filter(c=>c.year===y).length),[664,575,593])
  assert.equal(items.filter(c=>c.window).length,809)
  assert.equal(items.filter(c=>c.length>20).length,1826)
  let frames=0
  const checks=[]
  const counts={}
  const edm={}
  for(const meta of items){
    assert.match(meta.key,/^\d{10}-\d+$/)
    const c=checkClip(read(meta.key),meta)
    const test=releaseCheck(c)
    checks.push({...meta,...test})
    const focus=c.players.findIndex(p=>p.id===c.scorer)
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
      const source=c.players.findIndex(p=>p.number===97 && p.attack)
      const gaps=[15,5,0].map(offset=>measure(c,c.length-offset,source,focus).clearance)
      console.log('EDM P2 lane gaps',gaps)
      assert.ok(gaps[0]<1 && gaps[1]>5 && gaps[2]<2)
      assert.throws(()=>checkClip({...c,players:c.players.slice(1)},meta))
    }
  }
  console.log(items.length,'clips,',frames,'frames OK')
  console.log('Timeline default pair',counts,'EDM 97 to 29',edm)
  assert.deepEqual(['flips','strongFlip','changed','axisFlips'].map(key=>checks.filter(c=>c[key]).length),[208,35,676,206])
  assert.ok(checks.every(c=>!c.strongFlip || c.flips))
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
