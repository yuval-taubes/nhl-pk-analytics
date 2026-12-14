// Compare sampled film observations with the actual UI heuristic. No video or notes in Git.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { checkClip } from '../src/lab/replay/geometry.ts'
import { reviewMotion } from '../src/lab/replay/reviewMotion.ts'

const read = path => JSON.parse(readFileSync(path, 'utf8'))
const time = t => Number.isFinite(t) && t >= 0
// Round elapsed highlight times to centiseconds first, then to nearest tracking
// sample (ties toward release). Never snap missing observations onto the clip.
function offset(at, anchor) {
  return Math.floor((Math.round(at * 100) - Math.round(anchor * 100) + 5) / 10)
}

function compare(labels, frame, expected) {
  const samples = [-2,-1,0,1,2].map(d => labels[frame+d])
  const center = samples[2]
  const status = center === undefined ? 'outside'
    : expected === 'unclear' ? 'unclear'
    : expected === 'free' ? (center === null ? 'abstain' : 'conflict')
    : center === null ? 'miss' : center === expected ? 'match' : 'wrong'
  const stability = samples.includes(undefined) ? 'partial'
    : samples.every(x => x === center) ? 'stable' : 'sensitive'
  return { samples, status, stability }
}

function review(c, entry) {
  const {anchor, bracket, checks, cohort, videoId} = entry
  assert.ok(['teaching','pilot'].includes(cohort))
  assert.match(videoId, /^\d+$/)
  assert.ok(c.video.endsWith('-'+videoId), 'Wrong highlight for '+entry.key)
  assert.ok(time(anchor) && Array.isArray(checks) && checks.length)
  if (bracket !== undefined) {
    assert.ok(Array.isArray(bracket) && bracket.length === 2 && bracket.every(time))
    assert.ok(bracket[0] < anchor && anchor < bracket[1] && bracket[1]-bracket[0] <= 10)
  }
  const ids = c.players.map(p => (p.attack ? c.pp : c.pk)+':'+p.number)
  const motion = reviewMotion(c)
  const labels = motion.map(m => m.kind === 'control' ? ids[m.player] : null)
  const seen = new Set()
  return checks.map(({at,expected}) => {
    assert.ok(time(at))
    if (!['free','unclear'].includes(expected)) {
      assert.equal(ids.filter(id => id === expected).length, 1, 'Check team/jersey '+expected)
    }
    const frame = c.length + offset(at,anchor)
    assert.ok(!seen.has(frame), 'Repeated sample in '+entry.key)
    seen.add(frame)
    const result = compare(labels,frame,expected)
    const render = x => x === undefined ? 'out' : x ?? '-'
    const row = {key:entry.key, group:bracket ? cohort+'-uncertain' : cohort,
      motion:motion[frame]?.kind ?? 'outside',
      at, expected, center:render(labels[frame]), status:result.status,
      stability:result.stability, sweep:result.samples.map(render).join(' ')}
    if (bracket) {
      const first = c.length + offset(at,bracket[1])
      const last = c.length + offset(at,bracket[0])
      const possibilities = Array.from({length:last-first+1},(_,i) => render(labels[first+i]))
      row.bracket = [...new Set(possibilities)].join(' / ')
    }
    return row
  })
}

function audit(dir, path, json) {
  const packet = read(path)
  assert.equal(packet.schema,1)
  assert.ok(Array.isArray(packet.cases) && packet.cases.length)
  const index = new Map(read(join(dir,'index.json')).map(m => [m.key,m]))
  const games = new Set()
  const rows = packet.cases.flatMap(entry => {
    assert.match(entry.key,/^\d{10}-\d+$/)
    const meta = index.get(entry.key)
    assert.ok(meta, 'Missing replay '+entry.key)
    const game = entry.key.split('-')[0]
    assert.ok(!games.has(game), 'Repeated game '+game)
    games.add(game)
    const clip = checkClip(read(join(dir,entry.key+'.json')),meta)
    assert.equal(clip.video,meta.video)
    assert.equal(clip.pp,meta.pp)
    assert.equal(clip.pk,meta.pk)
    return review(clip,entry)
  })
  if (json) {
    console.log(JSON.stringify(rows))
    return
  }
  for (const group of new Set(rows.map(r => r.group))) {
    const subset = rows.filter(r => r.group === group)
    console.log(group, new Set(subset.map(r => r.key)).size, 'games; out = unavailable, - = no call')
    console.table(subset)
    if (group.endsWith('-uncertain')) {
      console.log('Unscored: exploratory midpoint; bracket lists all calls across possible anchors.')
      continue
    }
    const judged = subset.filter(r => !['unclear','outside'].includes(r.status))
    console.log('Judged games:',new Set(judged.map(r=>r.key)).size,
      'free-puck cues:',judged.filter(r=>r.expected==='free').map(r=>r.motion).join(', '))
    for (const status of new Set(subset.map(r => r.status))) {
      const results = subset.filter(r => r.status === status)
      console.log(status, results.length, ...['stable','sensitive','partial'].map(s =>
        s+':'+results.filter(r => r.stability === s).length))
    }
  }
}

function selfTest() {
  const track = (path,rival=30) => ({
    players:Array.from({length:11},(_,i)=>({goalie:i>=9})),
    spots:path.map(p=>[[0,0],[rival,0],...Array(9).fill([40,40]),p])
  })
  const turn = [[-12,0],[-6,0],[0,0],[0,6],[0,12]]
  const middle = clip => reviewMotion(clip)[2].kind
  assert.equal(middle(track(turn)),'possible-touch')
  assert.equal(middle(track(turn,1)),'unknown')
  const goalie = track(turn)
  goalie.players[0].goalie=true
  assert.equal(middle(goalie),'unknown')
  assert.equal(middle(track(turn.map(([x,y])=>[x,-y]))),'possible-touch')
  assert.equal(middle(track(turn.map(([x,y])=>[x+10,y]))),'unknown')
  const line = [-8,-4,0,4,8].map(x=>[x,0])
  assert.equal(middle(track(line)),'unknown')
  assert.equal(middle(track(line.map(([x])=>[x,8]))),'transit')
  assert.equal(reviewMotion(track(line.slice(0,3))).at(-1).kind,'arrival')
  assert.equal(middle(track([[0,0],[0,0],[0,0]])),'control')
  const labels = [null,'EDM:2','EDM:2','CGY:2',null,null,null,null,null]
  assert.equal(offset(10.48,13.2),-27)
  assert.equal(offset(3.2,3.25),0)
  assert.equal(compare(labels,2,'EDM:2').status,'match')
  assert.equal(compare(labels,3,'EDM:2').status,'wrong')
  assert.equal(compare(labels,4,'EDM:2').status,'miss')
  assert.equal(compare(labels,3,'free').status,'conflict')
  assert.equal(compare(labels,4,'free').status,'abstain')
  assert.equal(compare(labels,4,'free').stability,'sensitive')
  assert.equal(compare(labels,6,'free').stability,'stable')
  assert.equal(compare(labels,3,'unclear').status,'unclear')
  for (const j of [0,8]) assert.equal(compare(labels,j,'free').stability,'partial')
  for (const j of [-1,9]) assert.equal(compare(labels,j,'free').status,'outside')
  const c = {video:'test-123',pp:'EDM',pk:'CGY',length:4,
    players:Array.from({length:11},(_,i)=>({number:i+1,attack:i<5})),
    spots:Array.from({length:5},()=>[[0,0],...Array(10).fill([12,12]),[1,0]])}
  const entry = {cohort:'pilot',anchor:1,videoId:'123',checks:[{at:0.8,expected:'EDM:1'}]}
  assert.equal(review(c,entry)[0].status,'match')
  assert.equal(review(c,{...entry,bracket:[0.5,1.5]})[0].group,'pilot-uncertain')
  assert.throws(()=>review(c,{...entry,videoId:'456'}))
  assert.throws(()=>review(c,{...entry,checks:[...entry.checks,...entry.checks]}))
  assert.throws(()=>review(c,{...entry,checks:[{at:0.8,expected:'CGY:1'}]}))
  console.log('Film comparison checks passed')
}

const [, , dir, path] = process.argv
if (dir === '--self-test') selfTest()
else if (dir && path) audit(dir,path,process.argv[4]==='--json')
else throw new Error('Provide REPLAY_DIRECTORY PRIVATE_REVIEW.json or --self-test')
