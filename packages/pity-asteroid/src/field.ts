/**
 * The field, in field units: a sheet whose edges are sewn together.
 *
 * What leaves on the right comes back on the left, and the same top to
 * bottom, so "how far apart are these two" always means the short way round
 * (`gap`). Everything that hits, dodges or aims asks it that way; nothing in
 * the rules has to know it is near an edge.
 *
 * The other Pity boards are one fixed shape in the middle of the glass. This
 * one takes the shape of the screen, because the edges are part of the game
 * and an edge in the middle of a monitor would be a wall nobody can see. The
 * *area* is what stays the same, so a phone and a monitor are equally crowded.
 */
export interface Field {
  w: number
  h: number
}

const AREA = 86_400
/** Past these a field is a corridor; ./view leaves a margin instead. */
const NARROWEST = 0.42
const WIDEST = 2.6

export function fieldFor(width: number, height: number): Field {
  const shape = Math.max(NARROWEST, Math.min(WIDEST, width / Math.max(height, 1)))
  const w = Math.sqrt(AREA * shape)
  return { w, h: AREA / w }
}

/** Back onto the sheet. */
export const wrap = (v: number, size: number) => ((v % size) + size) % size

/** From `a` to `b` the short way round, signed. */
export function gap(a: number, b: number, size: number): number {
  const d = wrap(b - a, size)
  return d > size / 2 ? d - size : d
}

interface Point {
  x: number
  y: number
}

export const distance = (f: Field, a: Point, b: Point) => Math.hypot(gap(a.x, b.x, f.w), gap(a.y, b.y, f.h))

/** The heading from one point to another, the short way round. */
export const bearing = (f: Field, from: Point, to: Point) => Math.atan2(gap(from.y, to.y, f.h), gap(from.x, to.x, f.w))

/** The turn from heading `a` to heading `b`, -PI to PI. */
export const turnTo = (a: number, b: number) => gap(a, b, Math.PI * 2)
