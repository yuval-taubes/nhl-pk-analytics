import type { Clip } from './geometry.ts'
import { possession } from './possession.ts'
import { reviewMotion } from './reviewMotion.ts'
import { contactCues } from './contacts.ts'

type Span = {start:number; end:number} & (
  | {kind:'control'; player:number}
  | {kind:'transit'|'unknown'|'finish'}
)

// Only control and open-ice motion are ready to display. Never infer a
// receiver from neighbouring runs or include the playback tail in analysis.
export function timeline(c:Pick<Clip,'spots'|'players'|'finish'>) {
  const track=possession(c)
  const motion=reviewMotion(c,track)
  const spans:Span[]=[]
  const frames:Span[]=[]
  const starts=new Map(track.runs.map(r=>[r.start,r]))
  const total=motion.length+(c.finish?.length??0)
  for(let j=0;j<total;j++){
    const run=starts.get(j)
    const prior=spans.at(-1)
    if(run) spans.push({kind:'control',...run})
    else if(motion[j]?.kind!=='control'){
      const kind=j>=motion.length?'finish':motion[j].kind==='transit'?'transit':'unknown'
      if(prior?.kind===kind) prior.end=j
      else spans.push({kind,start:j,end:j})
    }
    frames.push(spans[spans.length-1])
  }
  return {frames,spans,runs:track.runs,transits:spans.filter(s=>s.kind==='transit'),cues:contactCues(c,motion)}
}

// Range inputs place the thumb at sample centres. Boundaries are halfway
// between samples, clipped at the first and last centre.
export function bounds(span:Span,end:number){
  const left=Math.max(0,span.start-.5)
  const right=Math.min(end,span.end+.5)
  return {left:left/end*100,width:(right-left)/end*100}
}

// Net displacement from just before the first transit sample to the playhead.
// A one-frame transit still contains one measured step. Never look past at.
export function transitRead(c:Pick<Clip,'spots'>,start:number,at:number){
  const [x,y]=c.spots[start-1][11]
  const [a,b]=c.spots[at][11]
  const across=Math.abs(b-y), depth=a-x
  const direction=depth>=0?'toward goal line':'back up ice'
  return across.toFixed(1)+' ft across · '+(Math.abs(depth)<.05?'no depth change':
    Math.abs(depth).toFixed(1)+' ft '+direction)
}
