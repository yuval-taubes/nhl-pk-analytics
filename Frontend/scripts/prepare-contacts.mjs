// Build a private, two-reader exercise. No video downloads or writes to the source library.
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,relative,resolve,isAbsolute,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {checkClip} from '../src/lab/replay/geometry.ts'
import {timeline} from '../src/lab/replay/timeline.ts'

const [dir,blind,pilot,output]=process.argv.slice(2)
const repo=fileURLToPath(new URL('../../',import.meta.url))
const dest=resolve(output)
const rel=relative(repo,dest)
assert.ok(isAbsolute(rel)||rel.startsWith('..'+sep),'Use a new private folder outside Git')
const read=p=>JSON.parse(readFileSync(p,'utf8'))
const seed='pk-contact-v1'
const hash=s=>createHash('sha256').update(s).digest('hex')
const rank=(tag,key)=>hash(seed+':'+tag+':'+key)
const order=tag=>(a,b)=>rank(tag,a.key).localeCompare(rank(tag,b.key))
const game=k=>k.split('-')[0]
const previous=readFileSync(join(blind,'review-A.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(s=>s.split(',')[1])
assert.equal(new Set(previous).size,200)
const checks=read(pilot).cases
assert.equal(checks.length,31)
const exclude=new Set([...previous,...read(join(blind,'coordinator.json')).excluded_games.map(String),
  ...checks.map(c=>game(c.key)), '2023020019','2023020303','2023020452'])
assert.ok([...exclude].every(g=>/^20\d{8}$/.test(g)))
const index=read(join(dir,'index.json'))
assert.equal(index.length,1832)
const pool=[]
for(const meta of index){
  if(exclude.has(game(meta.key)) || meta.pp==='EDM' || meta.pk==='EDM')continue
  if(!/^https:\/\/(www\.)?nhl\.com\/video\/[a-zA-Z0-9-]+$/.test(meta.video))continue
  const c=checkClip(read(join(dir,meta.key+'.json')),meta)
  assert.equal(c.video,meta.video)
  const cues=timeline(c).cues.map(({kind,at,player})=>({kind,offset:at-c.length,
    team:c.players[player].attack?c.pp:c.pk,number:c.players[player].number}))
  const group=['turn','arrival','settle'].find(g=>cues.some(x=>x.kind===g))??'none'
  pool.push({year:c.year,key:c.key,video:c.video,group,cues})
}
const used=new Set()
const selected=[]
for(const year of [2023,2024,2025]){
  for(const group of ['turn','arrival','settle','none']){
    const candidates=pool.filter(r=>r.year===year&&r.group===group).sort(order('select'))
    for(const r of candidates){
      if(used.has(game(r.key)))continue
      used.add(game(r.key))
      selected.push(r)
      if(selected.length%3===0)break
    }
    assert.equal(selected.filter(r=>r.group===group&&r.year===year).length,3)
  }
}
assert.equal(used.size,36)
assert.equal(new Set(selected.map(r=>r.video)).size,36)
const cases=selected.sort(order('id')).map((r,i)=>({...r,id:'F'+(101+i)}))
mkdirSync(dest)
const save=(name,data)=>writeFileSync(join(dest,name),data,{flag:'wx'})
const header=['case','highlight','visible','release_s','finish_type','team','jersey','earlier_touches','uncertainty','notes']
for(const tag of ['A','B']){
  const sheet=[header,...[...cases].sort(order(tag)).map(r=>[r.id,r.video,...Array(8).fill('')])]
  save('reader-'+tag+'.csv',sheet.map(row=>row.join(',')).join('\r\n')+'\r\n')
}
save('private-key.json',JSON.stringify({seed,indexHash:hash(readFileSync(join(dir,'index.json'))),cases},null,2))
console.log('36 distinct games; 3 per season and stratum. No pilot or prior review overlap.')
