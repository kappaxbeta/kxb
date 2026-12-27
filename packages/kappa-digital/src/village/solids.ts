import { SHAPES, type Span } from './shape-kinds'
import type { Shape } from './state'

/**
 * Anything that is in the way, or under a foot.
 *
 * A solid answers one question: at this spot, from what height to what height
 * are you? Walking, landing, bumping a head and putting a chair on a platform
 * are all made of that answer.
 */
export interface Solid {
  /** As far as it can possibly reach from its middle, so that most are ruled out at once. */
  x: number
  z: number
  reach: number
  spans(x: number, z: number): Span[]
}

/** A standing box: walls, furniture, the vendor. */
export function boxSolid(x: number, z: number, w: number, d: number, from: number, to: number): Solid {
  const span: Span[] = [[from, to]]
  return { x, z, reach: Math.hypot(w, d) / 2, spans: (px, pz) => (Math.abs(px - x) <= w / 2 && Math.abs(pz - z) <= d / 2 ? span : []) }
}

export const STEP_TURN = Math.PI / 12

/** How tall a piece stands, and how far it runs along the ground, laid down or not. */
export const tallness = (shape: Shape): number => (shape.lay ? shape.d : shape.h)
export const depth = (shape: Shape): number => (shape.lay ? shape.h : shape.d)

export function shapeSolid(shape: Shape): Solid {
  const { x, z, w, lay } = shape
  const kind = SHAPES[shape.shape]
  const long = depth(shape)
  const tall = tallness(shape)
  const cos = Math.cos(shape.turn * STEP_TURN)
  const sin = Math.sin(shape.turn * STEP_TURN)
  return {
    x, z, reach: Math.hypot(w, long) / 2,
    spans(px, pz) {
      const [dx, dz] = [px - x, pz - z]
      const u = ((dx * cos - dz * sin) / w) * 2
      const v = ((dx * sin + dz * cos) / long) * 2
      if (Math.abs(u) > 1 || Math.abs(v) > 1) return []
      // Lying down, the top points away from us and the front looks up.
      const spans = lay ? kind.across(u, -v) : kind.column(u, v)
      return spans.map(([from, to]) => [shape.y + ((from + 1) / 2) * tall, shape.y + ((to + 1) / 2) * tall])
    },
  }
}
