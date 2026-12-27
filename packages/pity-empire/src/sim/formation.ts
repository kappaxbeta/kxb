import { length } from './random'

/**
 * Standing in a shape: places for so many, facing the way they are going.
 *
 * Offsets are to the side and to the back, in steps, with the first place at
 * the point. ./commands turns them to face the goal.
 */
export const SHAPES = ['square', 'diamond', 'wedge', 'line'] as const
export type Shape = (typeof SHAPES)[number]

export function places(shape: Shape, count: number): [number, number][] {
  const out: [number, number][] = []
  if (shape === 'square') {
    const wide = Math.ceil(Math.sqrt(count))
    for (let index = 0; index < count; index += 1) out.push([(index % wide) - (wide - 1) / 2, Math.floor(index / wide) - (wide - 1) / 2])
  } else if (shape === 'line') {
    const wide = Math.min(10, count)
    for (let index = 0; index < count; index += 1) out.push([(index % wide) - (wide - 1) / 2, Math.floor(index / wide)])
  } else if (shape === 'wedge') {
    for (let row = 0; out.length < count; row += 1) for (let at = 0; at <= row && out.length < count; at += 1) out.push([at - row / 2, row * 0.9])
  } else {
    // Rings of a diamond, from the middle outwards, so that it is one at any number that fills it and nearly one at the rest.
    for (let ring = 0; out.length < count; ring += 1) {
      if (ring === 0) out.push([0, 0])
      for (let at = 0; at < ring && out.length < count; at += 1) {
        for (const [x, y] of [[at, at - ring], [ring - at, at], [-at, ring - at], [at - ring, -at]]) if (out.length < count) out.push([x, y])
      }
    }
  }
  return out
}

/** The places of a shape round a goal, turned to face away from where everybody is now. */
export function drawUp(shape: Shape, count: number, from: [number, number], goal: [number, number], gap: number): [number, number][] {
  const dx = goal[0] - from[0]
  const dy = goal[1] - from[1]
  const far = length(dx, dy)
  const [ux, uy] = far > 0.5 ? [dx / far, dy / far] : [0, -1]
  return places(shape, count).map(([side, back]) => [goal[0] + (-uy * side - ux * back) * gap, goal[1] + (ux * side - uy * back) * gap])
}
