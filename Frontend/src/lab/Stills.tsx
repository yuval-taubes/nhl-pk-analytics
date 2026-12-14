import { useState } from 'react'
import { geometry, type Still } from './tracking'
import type { Shot } from './data'
import './stills.css'

export function EndMarkings() {
  return (
    <g fill="none" stroke="#ea6676" strokeWidth=".32">
      <path d="M89 -36V36 M89 -9L100 -11 M89 9L100 11"/>
      <path d="M89 -4H85Q81 0 85 4H89Z" fill="#8fc5fc"/>
      <path d="M89 -3H92V3H89" stroke="#e4edf8" strokeWidth=".55"/>
      {[-22,22].map(y => (
        <g key={y} transform={'translate(69 '+y+')'}>
          <circle r="15"/>
          <circle r="1" fill="#ea6676"/>
          <path d="M-4 -2H-1V-6 M-4 2H-1V6 M4 2H1V6 M4 -2H1V-6 M-2 15v2 M2 15v2 M-2 -15v-2 M2 -15v-2"/>
        </g>
      ))}
      <path d="M25 -42.5V42.5" stroke="#5189ff" strokeWidth="1.1"/>
    </g>
  )
}

const times = ['2 s before','1 s before','Est. release']
const feet = (n:number) => Math.round(n)+' ft'

export default function Stills({clip,shot}:{clip:Still;shot:Shot}) {
  const [frame,setFrame] = useState(1)
  const [whole,setWhole] = useState(false)
  const [selected,setSelected] = useState<number>()
  const points = clip.spots[frame]
  const {closest,scorer,width} = geometry(clip,frame)
  const near = clip.players[closest.index]
  const [x,y] = points[scorer]
  const [dx,dy] = points[closest.index]
  const [px,py] = points[11]
  const needsFull = clip.spots.some(row => row.some(([x],i) => x<9 && !clip.players[i]?.goalie))
  const full = whole || needsFull
  const focus = selected ?? scorer
  const color = (attack:boolean) => (shot.PP === 'EDM') === attack ? '#ff883e' : '#6fbaff'
  const r = full ? 3.8 : 3
  const offIce = !full && points.some(([a])=>a<6)
  return (
    <div className="still-view">
      <div className="still-key">
        <b style={{color:color(true)}}>{shot.PP} PP</b>
        <b style={{color:color(false)}}>{shot.PK} PK</b>
        <span>Puck</span>
        {!needsFull && <button className="ice-btn" aria-pressed={full}
          onClick={()=>setWhole(!whole)}>{whole?'Zone view':'Full rink'}</button>}
      </div>
      <div className="play-stage">
        <div className="still-ice">
          <svg viewBox={full?'-105 -47 210 94':'6 -47 99 94'} role="group"
            aria-label={'5 on 4 attacking right, '+times[frame]}>
            <rect x="-100" y="-42.5" width="200" height="85" rx="28" fill="#0c1929" stroke="#e6edf7" strokeWidth=".6"/>
            <EndMarkings/>
            <g transform="rotate(180)"><EndMarkings/></g>
            <path d="M0 -42.5V42.5" stroke="#ea6676" strokeWidth=".6"/>
            <circle r="15" fill="none" stroke="#5189ff" strokeWidth=".4"/>
            <path d={`M${x} ${-y}L${dx} ${-dy}`} stroke="#6df4c4" strokeDasharray="1.1 .7" strokeWidth=".6"/>
            {clip.players.map((p,i)=>({...p,i})).sort((a,b)=>Number(a.i===focus)-Number(b.i===focus)).map(({i,...p})=>{
              const [a,b]=points[i]
              if(!full && a<6) return null
              return <g key={p.id} transform={`translate(${a} ${-b})`} role="button" tabIndex={0}
                aria-label={'Inspect '+p.name} aria-pressed={i===focus}
                onClick={()=>setSelected(i)} onKeyDown={e=>{ if(e.key==='Enter'||e.key===' '){e.preventDefault();setSelected(i)} }}>
                <title>#{p.number} {p.name}</title>
                <circle r={r} fill={color(p.attack)} stroke={i===focus?'white':'#071522'} strokeWidth={i===focus?'.65':'.35'}/>
                <text y=".15" fill="#06121c" textAnchor="middle" dominantBaseline="central" fontSize={r*1.08} fontWeight="800">{p.number}</text>
              </g>
            })}
            <circle cx={px} cy={-py} r={r*.46} fill="#060a11" stroke="white" strokeWidth=".55" pointerEvents="none"/>
          </svg>
          <select aria-label="Identify player" value={focus} onChange={e=>setSelected(+e.target.value)}>
            {clip.players.map((p,i)=>(
              <option key={p.id} value={i} disabled={!full && points[i][0]<6}>
                {p.attack?shot.PP:shot.PK} #{p.number} {p.name}
                {i===scorer?' · Scorer':p.goalie?' · Goalie':''}
              </option>
            ))}
          </select>
        </div>
        <div className="play-stats">
          <div><strong>{feet(closest.gap)}</strong><small>Scorer to nearest PK skater</small>
            <small>#{near.number} {near.name}</small></div>
          <div><strong>{feet(width)}</strong><small>PK width</small><small>Outermost skaters</small></div>
        </div>
      </div>
      <div className="ice-switch still-times">
        {times.map((t,i)=><button key={t} aria-pressed={frame===i} onClick={()=>setFrame(i)}>{t}</button>)}
      </div>
      <p>{clip.date} · {clip.window==='FACEOFF_START'?'Reconstructed from a faceoff':clip.window?'Linked window':'No full possession link'}
        {offIce?' · PP goalie outside view':''}</p>
      <p>Attack right · Three snapshots · Release estimated · Gaps exclude stick reach.</p>
    </div>
  )
}
