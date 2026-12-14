import { useState } from 'react'
import type { Clip } from './geometry'

type Review = {frame:number; status:string; text:string; correction:string; alternative:string; saved:string}
const prefix='pk:film:1:'
function readReviews(key:string):Review[] {
  try {
    const rows = JSON.parse(localStorage.getItem(prefix+key) ?? '[]')
    return Array.isArray(rows)? rows.filter(r=>r && Number.isInteger(r.frame)&&typeof r.text==='string'):[]
  } catch { return [] }
}

function downloadNotes() {
  const rows=Object.keys(localStorage).filter(k=>k.startsWith(prefix))
    .flatMap(k=>readReviews(k.slice(prefix.length)).map(r=>({sequence:k.slice(prefix.length),...r})))
  const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,rows},null,2)],{type:'application/json'}))
  const link=document.createElement('a')
  link.href=url
  link.download='pk-lab-film-notes.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}

const empty={status:'Uncertain',text:'',correction:'',alternative:''}
export default function Notes({clip,at,jump}:{clip:Clip;at:number;jump:(n:number)=>void}) {
  const [rows,setRows]=useState(()=>readReviews(clip.key))
  const [draft,setDraft]=useState(empty)
  const [error,setError]=useState('')
  const [edit,setEdit]=useState(-1)
  function save(){
    const next=[...rows]
    next[edit<0?rows.length:edit]={...draft,frame:clip.first+at,saved:new Date().toISOString()}
    try {
      localStorage.setItem(prefix+clip.key,JSON.stringify(next))
      setRows(next)
      setDraft(empty)
      setEdit(-1)
      setError('')
    } catch {setError('Browser storage unavailable. Copy your notes before changing plays.')}
  }
  return <section className="tr-notes">
    <h3>Film review · {rows.length} saved</h3>
    <small>Local to this browser. Save before switching plays. Corrections never change tracking.</small>
    {rows.map((r,i)=><article key={i}>
      <button onClick={()=>jump(r.frame-clip.first)}>{((r.frame-clip.release)/10).toFixed(1)} s · {r.status}</button>
      <p>{r.text}</p>
      {r.correction && <p>Correction: {r.correction}</p>}
      {r.alternative && <p>Alternative: {r.alternative}</p>}
      <button onClick={()=>{jump(r.frame-clip.first);setDraft(r);setEdit(i)}}>Edit</button>
    </article>)}
    <label>Film check<select value={draft.status} onChange={e=>setDraft({...draft,status:e.target.value})}>
      {['Uncertain','Matches film','Needs correction','Not visible'].map(t=><option key={t}>{t}</option>)}
    </select></label>
    {(['text','correction','alternative'] as const).map((k,i)=>
      <label key={k}>{['Hockey read','Correction / timing','Alternative explanation'][i]}
        <textarea rows={2} value={draft[k]} onChange={e=>setDraft({...draft,[k]:e.target.value})}/>
      </label>)}
    <button className="tr-action" disabled={!draft.text.trim()&&!draft.correction.trim()&&!draft.alternative.trim()} onClick={save}>
      {edit<0?'Save':'Update'} at {((at-clip.length)/10).toFixed(1)} s
    </button>
    {edit>=0 && <button onClick={()=>{setEdit(-1);setDraft(empty)}}>Cancel edit</button>}
    <button onClick={()=>{try {downloadNotes()} catch {setError('Storage unavailable')}}}>Export all notes</button>
    {error && <p role="alert">{error}</p>}
  </section>
}
