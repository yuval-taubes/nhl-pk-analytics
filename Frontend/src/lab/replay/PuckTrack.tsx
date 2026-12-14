import { memo } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Clip } from './geometry'
import { bounds, type timeline } from './timeline'

type Track=ReturnType<typeof timeline>
type Props={clip:Clip; track:Track; at:number; jump:(frame:number)=>void; description:string}

const Rail=memo(function Rail({clip,track}:Pick<Props,'clip'|'track'>){
  const end=track.frames.length-1
  return <div className="tr-rail" aria-hidden="true">
    {track.spans.map(span=>{
      const {left,width}=bounds(span,end)
      return <div key={span.start} className={'tr-band tr-'+(span.kind==='control'?'control-band':span.kind)}
        style={{left:left+'%',width:width+'%'}}>
        {span.kind==='control' && <b>#{clip.players[span.player].number}</b>}
      </div>
    })}
    <i style={{left:100*clip.length/end+'%'}}/>
  </div>
})

export default function PuckTrack({clip,track,at,jump,description}:Props){
  const {frames,transits}=track
  const prev=transits.findLast(t=>t.end<at)
  const next=transits.find(t=>t.start>at)
  return <>
    <div className="tr-seek">
      <Rail track={track} clip={clip}/>
      <input type="range" min={0} max={frames.length-1} value={at} aria-label="Replay frame"
        aria-valuetext={description} onChange={e=>jump(+e.target.value)}/>
    </div>
    <div className="tr-guide">
      <span><i className="tr-control-band"/>Control</span>
      <span><i className="tr-transit"/>In transit</span>
      <span><i className="tr-unknown"/>Unclear</span>
      {clip.finish?.length ? <span><i className="tr-finish"/>Finish</span> : null}
      {transits.length>0 && <div className="tr-skip">
        <button aria-label="Previous puck transit" disabled={!prev} onClick={()=>prev && jump(prev.start)}>
          <ChevronLeft size={16}/></button>
        <span>Transit</span>
        <button aria-label="Next puck transit" disabled={!next} onClick={()=>next && jump(next.start)}>
          <ChevronRight size={16}/></button>
      </div>}
    </div>
  </>
}
