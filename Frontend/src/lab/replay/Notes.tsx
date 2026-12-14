import { useState } from 'react'
import type { Clip } from './geometry'

type Observation={touch?:string; playerId?:number}
type Review = Observation & {frame:number; status:string; text:string; correction:string; alternative:string; saved:string}
const options=['One-timer','Received and settled','Quick redirection','Tip / deflection','Rebound','No contact','Cannot tell']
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

const empty={status:'Uncertain',text:'',correction:'',alternative:'',touch:'',playerId:0}
export default function Notes({clip,at,jump,running}:{clip:Clip;at:number;jump:(n:number)=>void;running:boolean}) {
  const [rows,setRows]=useState(()=>readReviews(clip.key))
  const [draft,setDraft]=useState(empty)
  const [error,setError]=useState('')
  const [edit,setEdit]=useState(-1)
  const label=(p:Clip['players'][number])=>(p.attack?clip.pp:clip.pk)+' #'+p.number+' '+p.name
  function save(){
    const next=[...rows]
    const {touch,playerId,...note}=draft
    next[edit<0?rows.length:edit]={...note,frame:clip.first+at,saved:new Date().toISOString(),
      ...(touch?{touch,playerId:playerId||undefined}:{})}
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
      {r.touch && <p className="tr-observation">Film: {r.touch}{clip.players.filter(p=>p.id===r.playerId).map(p=>' · '+label(p))}</p>}
      <button onClick={()=>{jump(r.frame-clip.first);setDraft({...empty,...r});setEdit(i)}}>Edit</button>
    </article>)}
    <label>Touch seen on film<select value={draft.touch} onChange={e=>setDraft({...draft,touch:e.target.value,playerId:0})}>
      <option value="">Not reviewed</option>
      {options.map(t=><option key={t}>{t}</option>)}
    </select></label>
    {draft.touch && <label>Player on film<select value={draft.playerId} onChange={e=>setDraft({...draft,playerId:+e.target.value})}>
      <option value={0}>Unidentified</option>
      {clip.players.map(p=><option key={p.id} value={p.id}>{label(p)}</option>)}
    </select></label>}
    <label>Film check<select value={draft.status} onChange={e=>setDraft({...draft,status:e.target.value})}>
      {['Uncertain','Matches film','Needs correction','Not visible'].map(t=><option key={t}>{t}</option>)}
    </select></label>
    {(['text','correction','alternative'] as const).map((k,i)=>
      <label key={k}>{['Hockey read','Correction / timing','Alternative explanation'][i]}
        <textarea rows={2} value={draft[k]} onChange={e=>setDraft({...draft,[k]:e.target.value})}/>
      </label>)}
    <button className="tr-action" disabled={running||(!draft.touch&&!draft.text.trim()&&!draft.correction.trim()&&!draft.alternative.trim())} onClick={save}>
      {edit<0?'Save':'Update'} at {((at-clip.length)/10).toFixed(1)} s
    </button>
    {edit>=0 && <button onClick={()=>{setEdit(-1);setDraft(empty)}}>Cancel edit</button>}
    <button onClick={()=>{try {downloadNotes()} catch {setError('Storage unavailable')}}}>Export all notes</button>
    {error && <p role="alert">{error}</p>}
  </section>
}
