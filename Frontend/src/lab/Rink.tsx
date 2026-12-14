import { useEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { areas, cells, number, percent, share, xgText, type Metric, type Profile, type Shot } from './data'
import { paint, startAngle, type Hit } from './ice'

type Props = {
  primary: Profile
  opponent?: Profile
  metric: Metric
  selectMetric: (m: Metric) => void
  onArea: (zone: number) => void
  focus: number
  play?: Shot
  step?: number
}
export default function Rink({
  primary,
  opponent,
  metric,
  selectMetric,
  onArea,
  focus,
  play,
  step = 1,
}: Props) {
  const [overhead, setFlat] = useState(!!play)
  const whole = !!play?.previousLocated && play.px < 25
  const flat = overhead || whole
  const [rotation, setRotation] = useState(startAngle)
  const [tip, setTip] = useState<{
    x: number
    y: number
    text: string
    columns: typeof columns
    flat: boolean
    area: number
    pinned: boolean
  }>()
  const canvas = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ x: number; angle: number } | null>(null)
  const hits = useRef<Hit[]>([])
  const columns = useMemo(
    () =>
      play
        ? []
        : primary.bins.map((stats, i) => {
            const value = share(stats, primary.total, metric),
              zone = areas[cells[i].area]
            if (opponent) {
              const other = share(opponent.bins[i], opponent.total, metric)
              return {
                value: Math.min(value, other),
                detail:
                  zone +
                  ' · PP ' +
                  percent(value) +
                  ' / PK ' +
                  percent(other) +
                  ' · ' +
                  stats.count +
                  ' / ' +
                  opponent.bins[i].count +
                  ' shots',
              }
            }
            return {
              value,
              detail:
                zone +
                ' · ' +
                percent(value) +
                ' share · ' +
                number(stats.count) +
                ' shots · ' +
                xgText(stats.xg) +
                ' xG',
            }
          }),
    [play, primary, opponent, metric]
  )
  useEffect(() => {
    const node = canvas.current!
    function draw() {
      hits.current = paint(node, {
        angle: play && flat ? Math.PI / 2 : flat ? 0 : rotation,
        flat,
        columns,
        focus,
        play,
        step,
      })
    }
    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(node)
    return () => observer.disconnect()
  }, [columns, flat, rotation, focus, play, step])
  const unit = metric === 'count' ? 'shot' : 'xG'
  function hit(x: number, y: number) {
    const context = canvas.current!.getContext('2d')!
    context.save()
    context.resetTransform()
    const result = hits.current.find((h) => context.isPointInPath(h.shape, x, y))
    context.restore()
    return result
  }
  return (
    <section className={'ice-panel' + (play ? ' play-ice' : '')} aria-label="Offensive zone">
      {!play && (
        <div className="ice-toolbar">
          <div className="ice-measure">
            <button aria-pressed={metric === 'xg'} onClick={() => selectMetric('xg')}>
              Expected goals
            </button>
            <button aria-pressed={metric === 'count'} onClick={() => selectMetric('count')}>
              Shot volume
            </button>
          </div>
          <div className="ice-switch compact">
            <button aria-pressed={!flat} onClick={() => setFlat(false)}>
              3D
            </button>
            <button aria-pressed={flat} onClick={() => setFlat(true)}>
              2D
            </button>
          </div>
        </div>
      )}
      {play && !whole && (
        <div className="event-camera">
          <div className="ice-switch compact">
            <button aria-pressed={flat} onClick={() => setFlat(true)}>
              2D
            </button>
            <button
              aria-pressed={!flat}
              onClick={() => {
                setRotation(startAngle)
                setFlat(false)
              }}
            >
              3D
            </button>
          </div>
          <small>{flat ? 'Event locations' : 'Drag to rotate'}</small>
        </div>
      )}
      <div className="ice-stage">
        <canvas
          ref={canvas}
          className={flat ? 'still' : ''}
          aria-label={
            play
              ? 'Recorded event and shot locations'
              : (flat ? 'Overhead' : 'Rotatable') +
                ' rink showing ' +
                unit +
                ' share by location. Select an area in the list beside the rink.'
          }
          onPointerDown={(e) => {
            if (play && flat) return
            e.currentTarget.setPointerCapture(e.pointerId)
            drag.current = { x: e.clientX, angle: rotation }
            setTip(undefined)
          }}
          onPointerMove={(e) => {
            if (play && flat) return
            if (drag.current) {
              if (!flat) setRotation(drag.current.angle + (e.clientX - drag.current.x) * 0.009)
              return
            }
            const { offsetX: x, offsetY: y } = e.nativeEvent
            const result = hit(x, y)
            setTip(
              result
                ? { x, y, text: result.detail, columns, flat, area: result.area, pinned: false }
                : undefined
            )
          }}
          onPointerCancel={() => {
            drag.current = null
          }}
          onPointerLeave={(e) => {
            if (e.pointerType !== 'touch') setTip(undefined)
          }}
          onPointerUp={(e) => {
            if (!drag.current) return
            if (Math.abs(e.clientX - drag.current.x) < 5) {
              const { offsetX: x, offsetY: y } = e.nativeEvent
              const result = hit(x, y)
              if (result) {
                onArea(result.area)
                setTip({
                  x,
                  y,
                  text: result.detail,
                  columns,
                  flat,
                  area: result.area,
                  pinned: e.pointerType === 'touch',
                })
              }
            }
            drag.current = null
          }}
        />
        {tip &&
          tip.columns === columns &&
          tip.flat === flat &&
          !play &&
          (focus < 0 || tip.area === focus || !tip.pinned) && (
            <div
              className="ice-tip"
              style={{ left: 'clamp(110px, ' + tip.x + 'px, 100% - 110px)', top: Math.max(60, tip.y) }}
            >
              {tip.text}
            </div>
          )}
      </div>
      {!play && (
        <div className="ice-bottom">
          <div className="ice-key">
            <strong>
              {opponent ? 'Shared ' : ''}
              {metric === 'count' ? 'shot' : 'expected goal'} share
            </strong>
            <i />
            <div>
              <span>0%</span>
              <span>1.1%</span>
              <span>5.5%+</span>
            </div>
          </div>
          <div className="ice-rotate">
            <button
              className="ice-btn"
              onClick={() => {
                setRotation(startAngle)
                setTip(undefined)
                onArea(-1)
              }}
            >
              <RotateCcw size={16} /> Reset
            </button>
            {!flat && <span>Drag to rotate</span>}
          </div>
        </div>
      )}
    </section>
  )
}
