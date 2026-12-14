import { useEffect, useState } from 'react'
import type { Shot } from './data'

export type Point = [number, number]
export type Still = {
  game: number
  event: number
  date: string
  scorer: number
  window: string | null
  players: { id: number; number: number; name: string; attack: boolean; goalie: boolean }[]
  spots: Point[][]
}
type Library = Record<number, Still>
export const pilot = import.meta.env.DEV && location.hash === '#/plays'
  && new URLSearchParams(location.search).get('review') === 'edm'
export const calgary = pilot && new URLSearchParams(location.search).get('game') === '20585'

export function useStills(year: number, shots: Shot[]) {
  const [library, setLibrary] = useState<Library>()
  useEffect(() => {
    if (!import.meta.env.DEV || year !== 2025) return
    const controller = new AbortController()
    async function load() {
      const res = await fetch('/__review/edm-2025', {signal: controller.signal})
      const data: Library = res.status === 200 ? await res.json() : {}
      const confirmed: Library = {}
      for (const shot of shots) {
        const item = data[shot.id]
        if (item && shot.event === 'GOAL' && (shot.PP === 'EDM' || shot.PK === 'EDM')
            && item.game === 2025000000 + shot.game && item.players.length === 11
            && item.players.some(p => p.id === item.scorer && p.attack && !p.goalie)
            && item.players.filter(p => !p.attack && !p.goalie).length === 4
            && item.spots.length === 3 && item.spots.every(frame => frame.length === 12 &&
              frame.every(([x,y]) => Number.isFinite(x) && Number.isFinite(y)))) {
          confirmed[shot.id] = item
        }
      }
      if (!controller.signal.aborted) setLibrary(confirmed)
    }
    void load().catch(() => { if (!controller.signal.aborted) setLibrary({}) })
    return () => controller.abort()
  }, [year, shots])
  return year === 2025 ? library : undefined
}

export function geometry(clip: Still, frame: number) {
  const points = clip.spots[frame]
  const scorer = clip.players.findIndex(p => p.id === clip.scorer)
  const [x,y] = points[scorer]
  const killers = clip.players.flatMap((p, i) => p.attack || p.goalie ? [] : [
    {index:i, y:points[i][1], gap:Math.hypot(x-points[i][0],y-points[i][1])}
  ])
  const ys = killers.map(p => p.y)
  const closest = killers.reduce((a,b) => a.gap < b.gap ? a : b)
  return { scorer, closest, width: Math.max(...ys)-Math.min(...ys) }
}
