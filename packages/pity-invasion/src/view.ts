import { FIELD_H, FIELD_W } from './field'

/**
 * Where the field sits on the screen.
 *
 * The board is upright, like the cabinet it remembers, so on a monitor it is
 * a tall column in the middle of a wide sky, and on a phone it fills the
 * width with sky above and floor below. Only the board scales; the sky, the
 * sun and the floor are drawn to the whole screen in ./draw-space, lined up
 * on the board's horizon so the two read as one picture.
 */
export interface View {
  w: number
  h: number
  dpr: number
  /** CSS pixels per field unit. */
  s: number
  /** CSS position of the field's top-left corner. */
  ox: number
  oy: number
}

export function fitView(w: number, h: number, dpr: number, top: number, bottom: number): View {
  const room = Math.max(h - top - bottom, 120)
  const s = Math.max(0.5, Math.min((w - 12) / FIELD_W, room / FIELD_H))
  return {
    w,
    h,
    dpr,
    s,
    ox: (w - FIELD_W * s) / 2,
    oy: top + (room - FIELD_H * s) / 2,
  }
}

/** A field point in CSS pixels. */
export const toScreen = (v: View, x: number, y: number): [number, number] => [v.ox + x * v.s, v.oy + y * v.s]

/** A CSS pixel in field units. */
export const toField = (v: View, sx: number, sy: number): [number, number] => [(sx - v.ox) / v.s, (sy - v.oy) / v.s]

/** Draw in field units from here on, nudged by a shake in CSS pixels. */
export function fieldSpace(ctx: CanvasRenderingContext2D, v: View, dx = 0, dy = 0) {
  const d = v.dpr
  ctx.setTransform(d * v.s, 0, 0, d * v.s, d * (v.ox + dx), d * (v.oy + dy))
}

/** Back to CSS pixels. */
export function screenSpace(ctx: CanvasRenderingContext2D, v: View) {
  ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0)
}
