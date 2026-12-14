import { useMemo } from 'react'
import { releaseCheck, type Clip } from './geometry'

type Props = { clip:Clip; at:number; jump:(frame:number)=>void }

function signed(value:number) {
  if (value === 0) return '0.0'
  if (Math.abs(value)<0.05) return value<0 ? '− trace' : '+ trace'
  return (value<0 ? '−' : '+')+Math.abs(value).toFixed(1)
}

export default function Timing({clip,at,jump}:Props) {
  const check=useMemo(()=>releaseCheck(clip),[clip])
  const summary=check.flips
    ? check.strongFlip ? 'Gap reverses by 1+ ft each way' : 'Gap changes direction'
    : check.max<0 ? 'Less space in all three windows'
    : check.min>0 ? 'More space in all three windows' : 'No clear reversal'
  return <details className="tr-time">
    <summary>
      <strong>Release check</strong>
      <span className={check.flips?'tr-caution':''}>{summary}</span>
    </summary>
    <p>Did {clip.name} gain space? Compare one second of play ending at release, or one or two frames earlier. Select a row to pause there.</p>
    <div className="tr-window" aria-hidden="true">
      <span>End</span><span>Nearest PK · ft</span><span>Change</span><span>Puck path</span>
    </div>
    {check.windows.map(w=>
      <button key={w.offset} className="tr-window" onClick={()=>jump(w.last)} aria-pressed={at===w.last}>
        <span>{w.offset===0?'Release':'−'+(-w.offset/10)+' s'}</span>
        <span>{w.start.ft.toFixed(1)} → {w.finish.ft.toFixed(1)}</span>
        <b>{signed(w.gap)} ft</b>
        <span>{w.ew>w.ns?'E–W':w.ew<w.ns?'N–S':'Equal'}</span>
      </button>
    )}
    <small>Positive = more space. Puck path shows which axis had more travel. No samples after estimated release.</small>
    <p>{check.changed
      ? 'The closest killer changed in the final second. Follow each defender before calling this a recovery.'
      : 'The same killer was closest throughout the final second. Either player could have changed the gap.'}</p>
    {check.axisFlips && <p className="tr-caution">The main direction of puck travel depends on timing.</p>}
  </details>
}
