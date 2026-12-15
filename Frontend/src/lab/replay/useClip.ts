import { useEffect, useState } from 'react'
import { checkClip, checkWatch, type Entry, type Clip, type WatchClip } from './geometry'

export async function read<T,>(key:string,signal:AbortSignal):Promise<T> {
  const response=await fetch('/__tactical/'+key+'.json',{signal})
  if(!response.ok) throw Error('Missing review file')
  return response.json()
}

// The caller keys its loader by item.key, so a changed selection starts empty.
export function useClip(item:Entry){
  const [clip,setClip]=useState<Clip|WatchClip>()
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    const controller=new AbortController()
    const request=item.watch
      ? read<WatchClip>('watch/'+item.key,controller.signal).then(c=>checkWatch(c,item))
      : read<Clip>(item.key,controller.signal).then(c=>checkClip(c,item))
    request.then(c=>{if(!controller.signal.aborted)setClip(c)})
      .catch(()=>{if(!controller.signal.aborted)setFailed(true)})
    return ()=>controller.abort()
  },[item])
  return {clip,failed}
}
