import { cells, type Shot } from './data'

export const startAngle = 0.214
export type Column = { value: number; detail: string }
export type Hit = { shape: Path2D; detail: string; area: number }
const colors = ['#3068ee', '#21b5fb', '#21dcc6', '#70e896', '#ffda34', '#ff8936', '#ff3458']
function shade(hex: string, light: number) {
  const n = parseInt(hex.slice(1), 16)
  return (
    'rgb(' +
    [n >> 16, (n >> 8) & 255, n & 255]
      .map((v) => Math.round(light < 0 ? v * (1 + light) : v + (255 - v) * light))
      .join(',') +
    ')'
  )
}
function heat(value: number) {
  const step = Math.min(6, 6 * Math.pow(value / 0.055, 0.43))
  const a = Math.floor(step),
    b = Math.min(6, a + 1)
  const channel = (i: number, k: number) => parseInt(colors[i].slice(k, k + 2), 16)
  return (
    '#' +
    [1, 3, 5]
      .map((k) =>
        Math.round(channel(a, k) * (1 - step + a) + channel(b, k) * (step - a))
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  )
}
const outline = new Path2D('M-42.5 37.5V-9.5A28 28 0 0 1 -14.5 -37.5H14.5A28 28 0 0 1 42.5 -9.5V37.5Z')
const fullIce = new Path2D()
fullIce.roundRect(-42.5, -100, 85, 200, 28)
type Point = [number, number]
const polygon = (...points: Point[]) => {
  const path = new Path2D()
  points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)))
  path.closePath()
  return path
}
function markings(ctx: CanvasRenderingContext2D) {
  ctx.save()
  ctx.clip(outline)
  ctx.lineWidth = 0.32
  ctx.strokeStyle = '#ef5362'
  ctx.stroke(new Path2D('M-43 -26.5H43 M-11 -37.5L-9 -26.5 M11 -37.5L9 -26.5'))
  const crease = new Path2D('M-4 -26.5V-22.5Q0 -18.5 4 -22.5V-26.5Z')
  ctx.fillStyle = '#8fc5fc'
  ctx.fill(crease)
  ctx.stroke(crease)
  for (const x of [-22, 22]) {
    ctx.save()
    ctx.translate(x, -6.5)
    ctx.beginPath()
    ctx.arc(0, 0, 15, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#ed5766'
    ctx.beginPath()
    ctx.arc(0, 0, 1, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke(
      new Path2D(
        'M-6 -1H-2V-4 M6 -1H2V-4 M-6 1H-2V4 M6 1H2V4 M-17 -2H-14.9M-17 2H-14.9 M17 -2H14.9M17 2H14.9'
      )
    )
    ctx.restore()
  }
  ctx.fillStyle = '#356fee'
  ctx.fillRect(-43, 36.3, 86, 1.2)
  ctx.restore()
}
export function paint(
  canvas: HTMLCanvasElement,
  options: {
    angle: number
    flat: boolean
    columns: Column[]
    focus: number
    play?: Shot
    step: number
  }
) {
  const { angle, flat, columns, focus, play, step } = options
  const ctx = canvas.getContext('2d')!
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    dpr = Math.min(2, window.devicePixelRatio || 1)
  const hits: Hit[] = []
  if (!w || !h) return hits
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, w, h)
  const cos = Math.cos(angle),
    sin = Math.sin(angle),
    pitch = flat ? 1 : 0.705
  const points: Point[] = [
    [-42.5, 37.5],
    [42.5, 37.5],
  ]
  for (const side of [-1, 1])
    for (let a = 0; a <= 90; a += 3) {
      points.push([
        side * (14.5 + 28 * Math.cos((a * Math.PI) / 180)),
        -9.5 - 28 * Math.sin((a * Math.PI) / 180),
      ])
    }
  const xs = points.map(([x, y]) => x * cos - y * sin),
    ys = points.map(([x, y]) => (x * sin + y * cos) * pitch)
  const left = Math.min(...xs),
    right = Math.max(...xs),
    low = Math.max(...ys) + 2.5
  let high = Math.min(...ys) - 1
  // Allow room above the tallest projected column even during rotation.
  if (!flat)
    columns.forEach(({ value }, i) => {
      const c = cells[i]
      if (value) high = Math.min(high, (-c.y * sin + (62.5 - c.x) * cos) * pitch - 45 * Math.sqrt(value) - 3)
    })
  const whole = play?.previousLocated && play.px < 25
  const scale = whole
    ? Math.min((w - 28) / 200, (h - 28) / 85)
    : play && !flat
    ? Math.min((w - 36) / (right - left), (h - 36) / (low - high))
    : play
    ? Math.min((w - 32) / 75, (h - 32) / 85)
    : Math.min(w / (right - left + 5), h / (low - high + 2))
  const cx = w / 2 - (scale * (left + right)) / 2,
    cy = h / 2 - (scale * (high + low)) / 2
  const pt = (u: number, d: number, z = 0): Point =>
    whole
      ? [w / 2 + scale * (62.5 - d), h / 2 + scale * u]
      : [cx + scale * (u * cos - d * sin), cy + scale * ((u * sin + d * cos) * pitch - z)]
  ctx.save()
  if (whole) {
    ctx.translate(w / 2, h / 2)
    ctx.scale(scale, scale)
    ctx.rotate(Math.PI / 2)
    ctx.strokeStyle = '#e6edf7'
    ctx.lineWidth = 1
    ctx.stroke(fullIce)
    ctx.strokeStyle = '#ef5362'
    ctx.lineWidth = 0.5
    ctx.beginPath()
    ctx.arc(0, 0, 15, 0, Math.PI * 2)
    ctx.moveTo(-42.5, 0)
    ctx.lineTo(42.5, 0)
    ctx.stroke()
    ctx.save()
    ctx.rotate(Math.PI)
    ctx.translate(0, -62.5)
    markings(ctx)
    ctx.restore()
    ctx.translate(0, -62.5)
  } else {
    ctx.translate(cx, cy)
    ctx.scale(scale, scale * pitch)
    ctx.rotate(angle)
  }
  if (!flat) {
    ctx.save()
    ctx.translate((2 * sin) / pitch, (2 * cos) / pitch)
    ctx.shadowBlur = 12 * dpr
    ctx.shadowColor = '#010407aa'
    ctx.shadowOffsetY = 6 * dpr
    ctx.fillStyle = '#77879b'
    ctx.fill(outline)
    ctx.restore()
    for (let j = 2; j > 0; j -= 0.15) {
      ctx.save()
      ctx.translate((j * sin) / pitch, (j * cos) / pitch)
      ctx.fillStyle = shade('#a8b9ce', 0.2 - j * 0.18)
      ctx.fill(outline)
      ctx.restore()
    }
  }
  const ice = ctx.createLinearGradient(-40, -35, 40, 40)
  ice.addColorStop(0, '#e7f0fa')
  ice.addColorStop(0.48, '#ffffff')
  ice.addColorStop(1, '#e3ebf8')
  ctx.fillStyle = ice
  if (!play || !flat) ctx.fill(outline)
  markings(ctx)
  if (!whole) {
    ctx.lineWidth = 0.48
    ctx.strokeStyle = play ? '#edf4ff' : '#b4c2d2'
    if (play) ctx.lineWidth = 0.72
    ctx.stroke(outline)
  }
  ctx.restore()
  // Goal frame and mesh in the same coordinate system as the ice.
  const post = flat ? 0 : 3.3
  ctx.lineWidth = scale * 0.11
  ctx.strokeStyle = play ? '#eef5ff' : '#8392a6'
  for (let i = -3; i <= 3.01; i += 0.3) {
    ctx.beginPath()
    ctx.moveTo(...pt(i, -26.5, post))
    ctx.lineTo(...pt(i * 0.9, -29.5, post * 0.75))
    ctx.lineTo(...pt(i * 0.9, -30))
    ctx.stroke()
  }
  for (let i = 0; i <= 1; i += 0.2) {
    ctx.beginPath()
    ctx.moveTo(...pt(-2.7, -30 + 0.5 * i, i * post * 0.75))
    ctx.lineTo(...pt(2.7, -30 + 0.5 * i, i * post * 0.75))
    ctx.stroke()
  }
  ctx.strokeStyle = '#c92d40'
  ctx.lineWidth = scale * 0.4
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(...pt(-3, -26.5))
  ctx.lineTo(...pt(-3, -26.5, post))
  ctx.lineTo(...pt(3, -26.5, post))
  ctx.lineTo(...pt(3, -26.5))
  ctx.stroke()
  const sorted = cells
    .map((c, i) => ({ ...c, i, depth: -c.y * sin + (62.5 - c.x) * cos }))
    .sort((a, b) => a.depth - b.depth)
  for (const { x, y, i, area } of sorted) {
    const col = columns[i]
    if (!col?.value) continue
    const v = col.value,
      z = flat ? 0 : 45 * Math.sqrt(v),
      u = -y,
      d = 62.5 - x
    const size = flat ? 1.85 : Math.min(1.4, 0.46 + 7.2 * Math.sqrt(v))
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) => [u + a * size, d + b * (flat ? 2.35 : size)])
    const bottom = corners.map(([a, b]) => pt(a, b)),
      top = corners.map(([a, b]) => pt(a, b, z))
    const color = heat(v)
    ctx.globalAlpha = focus === -1 || focus === area ? 1 : 0.24
    const shape = polygon(...top)
    if (!flat) {
      ctx.save()
      ctx.shadowBlur = scale * 1.2
      ctx.shadowOffsetY = scale * 0.65
      ctx.shadowColor = color + '99'
      ctx.fillStyle = color
      ctx.fill(polygon(...bottom))
      ctx.restore()
      for (let k = 0; k < 4; k++) {
        const next = (k + 1) % 4
        if (bottom[k][0] <= bottom[next][0]) continue
        const face = polygon(bottom[k], bottom[next], top[next], top[k])
        const grad = ctx.createLinearGradient(...top[k], ...bottom[k])
        grad.addColorStop(0, shade(color, k % 2 ? -0.19 : -0.05))
        grad.addColorStop(1, shade(color, k % 2 ? 0.03 : 0.32))
        ctx.fillStyle = grad
        ctx.fill(face)
        ctx.lineWidth = 0.65
        ctx.strokeStyle = '#ffffff66'
        ctx.stroke(face)
        shape.addPath(face)
      }
    }
    ctx.fillStyle = flat ? color : shade(color, 0.13)
    ctx.fill(polygon(...top))
    ctx.strokeStyle = '#ffffffa6'
    ctx.lineWidth = 0.65
    ctx.stroke(polygon(...top))
    hits.push({ shape, detail: col.detail, area })
  }
  ctx.globalAlpha = 1
  if (play) {
    const from = pt(-play.py, 62.5 - play.px),
      to = pt(-play.y, 62.5 - play.x)
    const r = Math.max(11, Math.min(16, scale * 3.3))
    const close = play.previousLocated && step > 0 && Math.hypot(from[0] - to[0], from[1] - to[1]) < 2 * r + 4
    const marker = ([x, y]: Point, color: string, label: string) => {
      if (close) {
        // Keep both anchors at the recorded coordinates. Offset just the number labels.
        const upper = from[1] <= to[1] ? '1' : '2'
        const direction = label === upper ? -1 : 1
        const offset = y + direction * 2.3 * r
        const bx = x + (x < w / 2 ? 1 : -1) * 2.4 * r
        const by = Math.max(r + 2, Math.min(h - r - 2, offset))
        ctx.strokeStyle = 'white'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(bx, by)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(x, y, 3.5, 0, Math.PI * 2)
        ctx.fillStyle = color
        ctx.fill()
        ctx.stroke()
        x = bx
        y = by
      }
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
      ctx.strokeStyle = 'white'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = 'white'
      ctx.font = 'bold ' + r + 'px Arial'
      ctx.fillText(label, x, y + 0.8)
    }
    if (play.previousLocated && step > 0) {
      ctx.save()
      ctx.setLineDash([5, 5])
      ctx.strokeStyle = flat ? '#d2e1f6' : '#536b88'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(...from)
      ctx.lineTo(...to)
      ctx.stroke()
      ctx.restore()
    }
    if (play.previousLocated) marker(from, '#1567df', '1')
    if (step > 0) marker(to, '#e22f47', '2')
  }
  return hits.reverse()
}
