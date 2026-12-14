import { EndMarkings } from '../Stills'
import type { Reaction } from './reaction'
import { type Clip, type XY, type measure } from './geometry'

type Props={
  traceLane:boolean
  reaction?:Reaction
  clip:Clip; at:number; focus:number; target:number; inspect:number; full:boolean; running:boolean
  analysis:ReturnType<typeof measure>; trails:boolean; shape:boolean; lanes:boolean
  handler:number|null; transitStart:number|null; choose:(i:number)=>void
}
const path=(points:XY[])=>points.map(([x,y])=>x+','+(-y)).join(' ')
export default function Board({clip,at,focus,target,inspect,full,running,handler,transitStart,analysis:m,trails,shape,lanes,choose,reaction,traceLane}:Props){
  const row=clip.spots[at]
  const pp=clip.pp==='EDM'?'#ff963e':'#67eac5'
  const pk=clip.pk==='EDM'?'#ff963e':'#72b5ff'
  const r=full?3.4:2.65
  const pivot=m.center
  const ordered=m.pk.map(i=>row[i]).sort(([x,y],[a,b])=>
    Math.atan2(y-pivot[1],x-pivot[0])-Math.atan2(b-pivot[1],a-pivot[0]))
  const tail=clip.spots.slice(Math.max(0,at-10),at+1)
  const read=reaction && at>=reaction.window.start && at<=reaction.window.end ? reaction : null
  const trace=read && (m.pk.includes(inspect)?inspect:read.initial.i)
  return <>
    <div className="tr-key"><b style={{color:pp}}>{clip.pp} PP</b><b style={{color:pk}}>{clip.pk} PK</b>
      <span>Attack right</span><span>{at>clip.length?'Finish':running?'Pause to inspect':full?'Full rink':'Offensive end'}</span>
    </div>
    <svg className="tr-board" viewBox={full?'-105 -47 210 94':'4 -47 102 94'} aria-label="Tactical rink">
      <rect x="-100" y="-42.5" width="200" height="85" rx="28" fill="#0d2336" stroke="#a9c1db" strokeWidth=".52"/>
      <EndMarkings/><g transform="rotate(180)"><EndMarkings/></g>
      <path d="M0 -42.5V42.5" stroke="#ea6676" strokeWidth=".6"/>
      <circle r="15" fill="none" stroke="#5189ff" strokeWidth=".4"/>
      {shape && <>
        <polygon points={path(ordered)} fill={pk} fillOpacity=".14" stroke={pk} strokeWidth=".4"/>
        <path transform={'translate('+pivot[0]+' '+(-pivot[1])+')'} d="M-1.2 0H1.2M0 -1.2V1.2" stroke={pk} strokeWidth=".35"/>
      </>}
      {trails && <polyline points={path(tail.map(p=>p[11]))} stroke="#ffe067" strokeWidth=".55" fill="none"/>}
      {trails && transitStart!==null && <polyline className="tr-flight"
        points={path(clip.spots.slice(Math.max(0,at-10,transitStart-1),at+1).map(p=>p[11]))}
        stroke="#79d7ff" strokeWidth=".9" strokeLinecap="round" fill="none"/>}
      {!read && !running && lanes && m.pk.includes(inspect) && <polyline
        points={path([row[focus],row[inspect],row[target]])} fill="none" stroke="#ffe067" strokeWidth=".36"/>}
      {!read && lanes && m.lanes.filter(l=>!running || (traceLane && l.i===target)).map(l=><polyline key={l.i} points={path([row[focus],row[l.i]])}
        stroke={target===l.i?'#fff':'#9ab1c8'} fill="none" strokeWidth={target===l.i ? .56:.27} strokeDasharray="1 .8"/>)}
      {!running && trails && clip.players.map((p,i)=><polyline key={p.id} fill="none"
        points={path(tail.map(t=>t[i]))} stroke={p.attack?pp:pk}
        opacity={i===focus?1:.55} strokeWidth={i===focus ? .7:.32}/>)}
      {read && trace!==null && <g className="tr-ref" pointerEvents="none" fill="none" strokeWidth=".55">
        <circle cx={read.spot[0]} cy={-read.spot[1]} r={r*1.75} stroke="#70f5c8" strokeDasharray="1.3 .7"/>
        <circle cx={read.puck[0]} cy={-read.puck[1]} r={r*1.55} stroke="#79d7ff" strokeDasharray="1 .6"/>
        <circle cx={row[trace][0]} cy={-row[trace][1]} r={r*1.3} stroke="white"/>
        {trails && <polyline className="tr-route" stroke="white" strokeWidth=".8"
          points={path(clip.spots.slice(read.window.start,at+1).map(p=>p[trace]))}/>}
      </g>}
      {handler!==null && <circle className="tr-handler" cx={row[handler][0]} cy={-row[handler][1]}
        r={r*1.35} fill="none" stroke="#ffe067" strokeWidth=".55" pointerEvents="none"/>}
      {clip.players.map((p,i)=>({...p,i})).sort((a,b)=>Number(a.i===inspect)-Number(b.i===inspect)||Number(a.i===focus)-Number(b.i===focus)).map(p=>{
        const i=p.i,[a,b]=row[i]
        if(!full && a<6)return null
        const color=p.attack?pp:pk
        if(running || at>clip.length) return <g key={'dot'+i} transform={'translate('+a+' '+(-b)+')'}>
          <circle r={r} fill={color} stroke="#061629" strokeWidth=".4"/>
          <text y=".15" fill="#06121c" textAnchor="middle" dominantBaseline="central" fontSize={r*1.08} fontWeight="800">{p.number}</text>
        </g>
        return <g key={p.id} transform={'translate('+a+' '+(-b)+')'} role="button" tabIndex={0}
          aria-label={'Inspect '+p.name} aria-pressed={i===inspect}
          onClick={()=>choose(i)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(i)}}}>
          <title>#{p.number} {p.name}</title>
          <circle r={r} fill={color} stroke={i===focus?'white':i===inspect?'#ffe067':'#071522'} strokeWidth={i===focus||i===inspect?'.65':'.35'}/>
          <text y=".15" fill="#06121c" textAnchor="middle" dominantBaseline="central" fontSize={r*1.08} fontWeight="800">{p.number}</text>
        </g>
      })}
      <circle cx={row[11][0]} cy={-row[11][1]} r={r*.48} fill="#fff074" stroke="#00060c" strokeWidth=".55" pointerEvents="none"/>
    </svg>
  </>
}
