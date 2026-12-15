import { useEffectEvent, useLayoutEffect, useState } from 'react'
import { advance, type Run } from './playback'

export function usePlaybackPosition(run:Run|null,speed:number,onSample:(frame:number)=>void,at:number){
  const [cursor,setCursor]=useState<{run:Run;position:number}|null>(null)
  const rate=useEffectEvent(()=>speed)
  useLayoutEffect(()=>{
    if(!run)return
    let position=run.from
    let last=performance.now()
    let request:number
    function tick(now:number){
      if(!run)return
      const previous=Math.floor(position)
      position=advance(position,now-last,rate(),run.until)
      last=now
      setCursor({run,position})
      const sample=Math.floor(position)
      if(sample!==previous || sample===run.until)onSample(sample)
      if(position<run.until)request=requestAnimationFrame(tick)
    }
    // Time spent in another tab should not skip the play.
    const resume=()=>{last=performance.now()}
    document.addEventListener('visibilitychange',resume)
    request=requestAnimationFrame(tick)
    return ()=>{
      cancelAnimationFrame(request)
      document.removeEventListener('visibilitychange',resume)
    }
  },[run,onSample])
  return run && cursor?.run===run ? cursor.position : at
}
