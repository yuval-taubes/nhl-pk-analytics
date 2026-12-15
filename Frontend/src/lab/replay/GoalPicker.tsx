import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, ListVideo, X } from 'lucide-react'
import type { Entry } from './geometry'

type Pins = Record<string,number>

const date=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const label=(c:Entry)=>date.format(new Date(c.date))+' · '+c.pp+' vs '+c.pk+' · P'+c.period+' '+c.clock
const pageSize=30
type Props={prefix?:string; action?:string; list:Entry[]; pos:number; pins:Pins; choose:(key:string)=>void}

export default function GoalPicker({prefix,action="Choose goal",list,pos,pins,choose}:Props){
  const modal=useRef<HTMLDialogElement>(null)
  const [page,setPage]=useState(0)
  const [search,find]=useState('')
  const [opened,open]=useState(false)
  const selected=list[pos]
  const results=opened?list.filter(c=>[c.name,c.date,label(c),c.watch?'playback':'analysis'].join(' ')
    .toLowerCase().includes(search.trim().toLowerCase())):[]
  const first=page*pageSize
  function turn(n:number){
    setPage(n)
    modal.current?.querySelector('.tr-results')?.scrollTo(0,0)
  }
  return <>
    <button className="tr-pick" aria-label={action} disabled={!selected} onClick={()=>{
      find('');turn(Math.floor(pos/pageSize));open(true)
      modal.current?.showModal()
    }}>
      {prefix?<b>{prefix}</b>:<ListVideo size={20}/>}<span>{selected?selected.name+' · '+label(selected):'No matching goals'}</span>
    </button>
    <dialog className="tr-browser" ref={modal} onClose={()=>open(false)} aria-label="Browse goals">
      <div className="tr-between"><h2>Browse goals</h2>
        <button aria-label="Close goal browser" onClick={()=>modal.current?.close()}><X/></button>
      </div>
      <input type="search" aria-label="Search this list" placeholder="Player, opponent, month or period" value={search}
        onChange={e=>{find(e.target.value);turn(0)}}/>
      <div className="tr-results">
        {results.slice(first,first+pageSize).map((c,i)=><div key={c.key}>
          {(!i||results[first+i-1].key.split('-')[0]!==c.key.split('-')[0]||results[first+i-1].pp!==c.pp) &&
            <h3>{date.format(new Date(c.date))} · {c.pp} PP vs {c.pk} PK</h3>}
          <button aria-current={selected?.key===c.key?'true':undefined}
            onClick={()=>{modal.current?.close();choose(c.key)}}>
            <span>P{c.period} · {c.clock}</span><b>{c.name}</b>
            <small>{pins[c.key]!==undefined?'Saved · ':''}{c.watch?c.gap?'Partial':'Playback':'Analysis'}</small>
          </button>
        </div>)}
        {!results.length && <p>No matches in this list. Try a surname or team code.</p>}
      </div>
      <div className="tr-between">
        <button disabled={!page} onClick={()=>turn(page-1)} aria-label="Previous results"><ChevronLeft/></button>
        <span>{results.length?first+1:0}–{Math.min(first+pageSize,results.length)} of {results.length}</span>
        <button disabled={first+pageSize>=results.length} onClick={()=>turn(page+1)} aria-label="Next results"><ChevronRight/></button>
      </div>
    </dialog>
  </>
}
