import { FINISHES, SHAPES } from './shape-kinds'
import { FAR, form, HIGH, type Form } from './shapes'
import { depth, STEP_TURN, tallness } from './solids'
import { MOST, type Shape, type Village } from './state'

/**
 * Shapes that have been combined. They keep their own colours and sizes, and
 * from then on are picked up, turned, copied and scrapped as one sculpture.
 */
export const partsOf = (village: Village, shape: Shape): Shape[] => (shape.group ? village.shapes.filter((one) => one.group === shape.group) : [shape])
export const worthOfShapes = (shapes: readonly Shape[]): number => shapes.reduce((sum, one) => sum + SHAPES[one.shape].price, 0)

/** The box a shape fills, whichever way it is turned. */
function box(shape: Shape) {
  const [cos, sin] = [Math.abs(Math.cos(shape.turn * STEP_TURN)), Math.abs(Math.sin(shape.turn * STEP_TURN))]
  const [w, d] = [(shape.w * cos + depth(shape) * sin) / 2, (shape.w * sin + depth(shape) * cos) / 2]
  return { x: [shape.x - w, shape.x + w], y: [shape.y, shape.y + tallness(shape)], z: [shape.z - d, shape.z + d] }
}
const SLACK = 0.02
const meet = (a: Shape, b: Shape): boolean => {
  const [one, two] = [box(a), box(b)]
  return a.place === b.place && (['x', 'y', 'z'] as const).every((side) => one[side][0] <= two[side][1] + SLACK && two[side][0] <= one[side][1] + SLACK)
}

/** Whatever touches these and does not belong to them yet, with everything that is already part of it. */
export function touching(village: Village, parts: readonly Shape[]): Shape[] {
  const found = new Set<Shape>()
  for (const other of village.shapes) if (!parts.includes(other) && parts.some((one) => meet(one, other))) for (const part of partsOf(village, other)) found.add(part)
  return [...found]
}
export function combine(village: Village, shape: Shape): number {
  const parts = partsOf(village, shape)
  const more = touching(village, parts)
  if (more.length === 0) return 0
  const group = village.next++
  for (const one of [...parts, ...more]) one.group = group
  return parts.length + more.length
}
export function takeApart(village: Village, shape: Shape): void {
  for (const one of partsOf(village, shape)) delete one.group
}

/** Forms a whole sculpture. It turns by quarters, so that every piece still meets its neighbour afterwards. */
export function formAll(parts: readonly Shape[], anchor: Shape, how: Form): boolean {
  if (parts.length === 1) {
    form(anchor, how)
    return true
  }
  if ('move' in how) {
    const [x, y, z] = how.move
    const far = anchor.place === 'out' ? FAR.out : FAR.home
    // All of it or none of it: a piece stopped by an edge would be pushed out of place.
    if (!parts.every((one) => Math.abs(one.x + x) <= far && Math.abs(one.z + z) <= far && one.y + y >= 0 && one.y + y <= HIGH)) return false
    for (const one of parts) form(one, how)
    return true
  }
  if ('turn' in how) {
    const way = Math.sign(how.turn)
    for (const one of parts) {
      const [dx, dz] = [one.x - anchor.x, one.z - anchor.z]
      Object.assign(one, { x: anchor.x + way * dz, z: anchor.z - way * dx })
      form(one, { turn: way * 6 })
    }
    return true
  }
  // One coat of paint over all of it. To keep a piece as it is, take it apart, paint, and combine again.
  if ('colour' in how || 'tint' in how) {
    for (const one of parts) form(one, how)
    return true
  }
  if ('finish' in how) {
    const finish = FINISHES[(FINISHES.indexOf(anchor.finish) + 1) % FINISHES.length]
    for (const one of parts) one.finish = finish
    return true
  }
  return false
}

export const heightOf = (parts: readonly Shape[]): number => Math.max(...parts.map((one) => one.y + tallness(one))) - Math.min(...parts.map((one) => one.y))

/** A copy of all of it on top of all of it. Returns the copy of the piece that was held. */
export function copyAll(village: Village, shape: Shape): Shape | null {
  const parts = partsOf(village, shape)
  const cost = worthOfShapes(parts)
  const up = heightOf(parts)
  if (village.shapes.length + parts.length > MOST.shapes || village.bits < cost || parts.some((one) => one.y + up > HIGH)) return null
  village.bits -= cost
  const group = parts.length > 1 ? { group: village.next++ } : {}
  const twins = parts.map((one) => ({ ...one, ...group, id: village.next++, y: one.y + up }))
  village.shapes.push(...twins)
  return twins[parts.indexOf(shape)]
}
/** Scrap is worth exactly what it cost, so that trying something out is free. */
export function scrapAll(village: Village, shape: Shape): Shape[] {
  const parts = partsOf(village, shape)
  village.shapes = village.shapes.filter((one) => !parts.includes(one))
  village.bits += worthOfShapes(parts)
  return parts
}
export function unscrapAll(village: Village, parts: readonly Shape[]): boolean {
  const cost = worthOfShapes(parts)
  if (village.bits < cost || village.shapes.length + parts.length > MOST.shapes) return false
  village.bits -= cost
  village.shapes.push(...parts)
  return true
}
