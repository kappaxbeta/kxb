import { FINISHES, isInk, SHAPES, SHAPE_COLOURS, type ShapeKind } from './shape-kinds'
import { MOST, type Place, type Shape, type Village } from './state'
import { depth, STEP_TURN, type Solid } from './solids'
import { floorAt } from './world'

/** The Shape Lab: taking a shape out, and forming it. Quarter metres, so that pieces meet. */
export const GRAIN = 0.25
const SMALL = 0.25
const LARGE = 10
export const HIGH = 14
export const FAR = { out: 30, home: 10 } as const

const grain = (value: number) => Math.round(value / GRAIN) * GRAIN
const between = (low: number, value: number, high: number) => Math.max(low, Math.min(high, value))

/** Puts every number of a shape back where it is allowed to be. */
export function settle(shape: Shape): Shape {
  const far = shape.place === 'out' ? FAR.out : FAR.home
  shape.x = between(-far, grain(shape.x), far)
  shape.z = between(-far, grain(shape.z), far)
  shape.y = between(0, grain(shape.y), HIGH)
  for (const side of ['w', 'h', 'd'] as const) shape[side] = between(SMALL, grain(shape[side]), LARGE)
  shape.turn = ((shape.turn % 24) + 24) % 24
  return shape
}

/** Buys a shape and stands it in front of somebody. */
export function takeOut(village: Village, kind: ShapeKind, place: Place, x: number, z: number, solids: readonly Solid[], y: number): Shape | null {
  if (village.shapes.length >= MOST.shapes || village.bits < SHAPES[kind].price || (place !== 'out' && place !== 'home')) return null
  village.bits -= SHAPES[kind].price
  const [w, h, d] = SHAPES[kind].size
  const last = village.shapes.at(-1)
  const shape = settle({
    id: village.next++, shape: kind, place, x, z, y: floorAt(village, place, solids, x, z, y + 0.7) ?? 0, w, h, d, turn: 0, lay: false,
    colour: last?.colour ?? 0, finish: last?.finish ?? 'neon', ...(last?.tint ? { tint: last.tint } : {}),
  })
  village.shapes.push(shape)
  return shape
}

export type Form =
  | { move: [x: number, y: number, z: number] }
  | { stretch: 'w' | 'h' | 'd'; by: number }
  | { size: number }
  | { turn: number }
  | { lay: true }
  | { colour: number }
  | { tint: string }
  | { finish: true }

export function form(shape: Shape, how: Form): void {
  if ('move' in how) {
    shape.x += how.move[0]
    shape.y += how.move[1]
    shape.z += how.move[2]
  } else if ('stretch' in how) shape[how.stretch] += how.by * GRAIN
  else if ('size' in how) {
    // All three together, by the same share, so that a ball stays a ball.
    const now = Math.max(shape.w, shape.h, shape.d)
    const next = between(SMALL * 2, now + how.size * GRAIN * 2, LARGE)
    for (const side of ['w', 'h', 'd'] as const) shape[side] *= next / now
  } else if ('turn' in how) shape.turn += how.turn
  else if ('lay' in how) shape.lay = !shape.lay
  else if ('colour' in how) {
    shape.colour = ((how.colour % SHAPE_COLOURS.length) + SHAPE_COLOURS.length) % SHAPE_COLOURS.length
    delete shape.tint
  } else if ('tint' in how) {
    if (isInk(how.tint)) shape.tint = how.tint
  }
  else shape.finish = FINISHES[(FINISHES.indexOf(shape.finish) + 1) % FINISHES.length]
  settle(shape)
}

/** The piece somebody means: one they are looking at or standing on, the nearest first. */
export function shapeNear(village: Village, place: Place, at: { x: number; z: number; face: number }): Shape | undefined {
  const [px, pz] = [at.x + Math.sin(at.face) * 0.9, at.z + Math.cos(at.face) * 0.9]
  const away = (shape: Shape) => {
    const [cos, sin] = [Math.cos(shape.turn * STEP_TURN), Math.sin(shape.turn * STEP_TURN)]
    const [dx, dz] = [px - shape.x, pz - shape.z]
    return Math.hypot(Math.max(0, Math.abs(dx * cos - dz * sin) - shape.w / 2), Math.max(0, Math.abs(dx * sin + dz * cos) - depth(shape) / 2))
  }
  return village.shapes
    .filter((shape) => shape.place === place)
    .map((shape) => ({ shape, far: away(shape) }))
    .filter(({ far }) => far < 1.4)
    .sort((a, b) => a.far - b.far || b.shape.y - a.shape.y)[0]?.shape
}
