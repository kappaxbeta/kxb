import type { Field } from './field'

/**
 * Where the field sits on the screen: all of it, unless the screen is so long
 * and thin that ./field refused to follow, and then in the middle.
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

export function fitView(w: number, h: number, dpr: number, field: Field): View {
  const s = Math.max(0.1, Math.min(w / field.w, h / field.h))
  return { w, h, dpr, s, ox: (w - field.w * s) / 2, oy: (h - field.h * s) / 2 }
}

/** A CSS pixel in field units. */
export const toField = (v: View, sx: number, sy: number) => ({ x: (sx - v.ox) / v.s, y: (sy - v.oy) / v.s })

/** Draw in field units from here on, nudged by a shake in CSS pixels. */
export function fieldSpace(ctx: CanvasRenderingContext2D, v: View, dx = 0, dy = 0) {
  const d = v.dpr
  ctx.setTransform(d * v.s, 0, 0, d * v.s, d * (v.ox + dx), d * (v.oy + dy))
}

/** Back to CSS pixels. */
export function screenSpace(ctx: CanvasRenderingContext2D, v: View) {
  ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0)
}

/**
 * Draw something once, and again on the far side if it hangs over an edge, so
 * a rock leaves by one side while it is still arriving by the other.
 */
export function eachCopy(field: Field, x: number, y: number, reach: number, draw: (x: number, y: number) => void) {
  const xs = [x, ...(x < reach ? [x + field.w] : []), ...(x > field.w - reach ? [x - field.w] : [])]
  const ys = [y, ...(y < reach ? [y + field.h] : []), ...(y > field.h - reach ? [y - field.h] : [])]
  for (const cx of xs) for (const cy of ys) draw(cx, cy)
}
