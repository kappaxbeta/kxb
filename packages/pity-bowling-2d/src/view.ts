import { APPROACH_Y, GUTTER_OUT, PIT } from './lane'

/**
 * Where the lane sits on the screen.
 *
 * A lane is a long thin thing, so it runs along the screen's long side: upright
 * on a phone (bowler at the bottom, pins at the top), lying down on a monitor
 * (bowler on the left, pins on the right). Stood upright on a wide screen it
 * was a ribbon down the middle with pins the size of full stops; turned, the
 * same lane is twice the size.
 *
 * Both are the same map - an origin and two axis vectors - so nothing that
 * draws or reads the pointer needs to know which way up it is. The two
 * mappings even have the same handedness, so an arc drawn clockwise in lane
 * space is clockwise on screen either way.
 */
export interface View {
  w: number
  h: number
  dpr: number
  /** CSS pixels per lane width. */
  s: number
  /** Lying down: pins to the right. */
  turned: boolean
  /** Screen position of the foul line's centre. */
  px: number
  py: number
  /** Screen step for one lane width across (x) ... */
  ax: number
  ay: number
  /** ... and one lane width along, toward the pins (y). */
  bx: number
  by: number
}

const FROM = APPROACH_Y - 0.3
const TO = PIT + 0.32
const ACROSS = GUTTER_OUT * 2 + 0.24

export function fitView(w: number, h: number, dpr: number, top: number, bottom: number): View {
  const room = Math.max(h - top - bottom, 100)
  const turned = w > h * 1.15
  if (turned) {
    const s = Math.min((w * 0.96) / (TO - FROM), room / ACROSS)
    const used = (TO - FROM) * s
    return {
      w, h, dpr, s, turned,
      px: (w - used) / 2 - FROM * s,
      py: top + room / 2,
      ax: 0, ay: s, bx: s, by: 0,
    }
  }
  const s = Math.min(room / (TO - FROM), (w * 0.94) / ACROSS)
  const used = (TO - FROM) * s
  return {
    w, h, dpr, s, turned,
    px: w / 2,
    py: top + (room - used) / 2 + used + FROM * s,
    ax: s, ay: 0, bx: 0, by: -s,
  }
}

export function toScreen(v: View, x: number, y: number): [number, number] {
  return [v.px + x * v.ax + y * v.bx, v.py + x * v.ay + y * v.by]
}

export function toLane(v: View, sx: number, sy: number): [number, number] {
  const dx = sx - v.px
  const dy = sy - v.py
  const det = v.ax * v.by - v.bx * v.ay
  return [(dx * v.by - dy * v.bx) / det, (dy * v.ax - dx * v.ay) / det]
}

/** Draw in lane widths from here on: y toward the pins, x across. */
export function laneSpace(ctx: CanvasRenderingContext2D, v: View) {
  const d = v.dpr
  ctx.setTransform(d * v.ax, d * v.ay, d * v.bx, d * v.by, d * v.px, d * v.py)
}

/** Back to CSS pixels. */
export function screenSpace(ctx: CanvasRenderingContext2D, v: View) {
  ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0)
}

/** The lane's outline on screen, gutters included: [left, top, right, bottom]. */
export function laneRect(v: View): [number, number, number, number] {
  const a = toScreen(v, -GUTTER_OUT, TO - 0.1)
  const b = toScreen(v, GUTTER_OUT, FROM + 0.05)
  return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]
}
