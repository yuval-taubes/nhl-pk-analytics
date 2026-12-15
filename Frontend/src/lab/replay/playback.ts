import type { XY } from './geometry'

export type Run = { from: number; until: number; review: boolean }

// Map one shared clock to two unmodified source timelines (inclusive bounds).
export function overlap(endA:number,endB:number,anchorA:number,anchorB:number){
  const zero=Math.min(anchorA,anchorB)
  return {
    startA:anchorA-zero, startB:anchorB-zero, zero,
    end:zero+Math.min(endA-anchorA,endB-anchorB)
  }
}

// Fractional positions are display-only. One source step is always 100 ms.
export function advance(position: number, elapsedMs: number, speed: number, stop: number) {
  return Math.min(stop, position + Math.max(0, elapsedMs) * speed / 100)
}

export function displayRow(rows: XY[][], position: number): XY[] {
  const at = Math.floor(position)
  const fraction = position - at
  const row = rows[at]
  const next = rows[at + 1]
  if (!fraction || !next) return row
  // Straight segments preserve the endpoints, including abrupt puck reversals.
  return row.map(([x, y], i) => [
    x + (next[i][0] - x) * fraction,
    y + (next[i][1] - y) * fraction,
  ])
}
