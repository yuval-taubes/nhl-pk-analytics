// Descriptive cross-check only. The archived shot type isn't a one-timer label.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {checkClip} from '../src/lab/replay/geometry.ts'
import {timeline} from '../src/lab/replay/timeline.ts'

const [dir,quality]=process.argv.slice(2)
const load=key=>JSON.parse(readFileSync(join(dir,key+'.json'),'utf8'))
// Only use the fixed, unquoted prefix of the Phase 0 CSV. Ignore free-text columns.
const [head,...rows]=readFileSync(quality,'utf8').trim().split(/\r?\n/)
assert.equal(head.split(',').slice(1,8).join(','),'game_id,event_id,pbp_scorer_id,scoring_team_id,home_team_id,away_team_id,shot_type')
const shots=new Map()
for(const line of rows){
  const [,game,event,scorer,,,,type]=line.split(',',8)
  const key=game+'-'+event
  assert.match(key,/^\d{10}-\d+$/)
  assert.match(type,/^[a-z-]*$/)
  assert.ok(!shots.has(key))
  shots.set(key,{scorer:+scorer,type:type||'unknown'})
}
const counts={}
function count(group,cues){
  const r=counts[group]??={goals:0,any:0,arrival:0,turn:0,settle:0}
  r.goals++
  if(cues.length)r.any++
  for(const k of new Set(cues.map(c=>c.kind)))r[k]++
}
for(const m of load('index')){
  const c=checkClip(load(m.key),m)
  const q=shots.get(c.key)
  assert.equal(q?.scorer,c.scorer)
  const {cues}=timeline(c)
  count('All',cues)
  count('Shot: '+q.type,cues)
  if(c.pp==='EDM' && c.year===2025)count('EDM 2025-26',cues)
  if(c.key.startsWith('2025020585-'))console.log('Calgary P'+c.period,cues.map(t=>[t.kind,t.at-c.length,c.players[t.player].name]))
}
console.table(counts)
