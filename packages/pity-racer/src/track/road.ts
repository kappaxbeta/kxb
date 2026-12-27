import { blend, type Point } from './stunts'
import { along, cross, dot, gap, scale, sub, unit, UP, type Vec } from './vec'

/**
 * The finished road: an even run of points, each knowing which way is forward,
 * up and right, how hard it turns and how steeply it climbs.
 *
 * Everything else is in road coordinates - how far along, how far to the right
 * - and only the picture ever turns those into a place in the world. That is
 * why a looping needs no physics of its own: along it, a car is simply going
 * straight on.
 */

export type Road = {
  /** Metres round, and metres between two points. */
  length: number
  step: number
  count: number
  at: Vec[]
  ahead: Vec[]
  up: Vec[]
  right: Vec[]
  /** One over the radius, positive to the right as the driver sees it. */
  bend: number[]
  /** Which stunt a point is part of, if any. */
  stunt: ('loop' | 'twist' | null)[]
}

const STEP = 2
/** How far a bend leans, in lean per unit of bend. */
const BANK = 15

export function layRoad(raw: readonly Point[]): Road {
  let points = evenPoints(raw)
  for (let round = 0; round < 5; round += 1) points = settle(points)
  points = evenPoints(points)

  const count = points.length
  const at = points.map((p) => p.at)
  const wrap = (index: number) => ((index % count) + count) % count
  const ahead = at.map((_, index) => unit(sub(at[wrap(index + 1)], at[wrap(index - 1)])))

  const frame = (ups: readonly Vec[]) => {
    const up = ups.map((u, index) => unit(along(u, ahead[index], -dot(u, ahead[index]))))
    const right = up.map((u, index) => cross(ahead[index], u))
    return { up, right }
  }
  const step = at.reduce((total, p, index) => total + gap(p, at[wrap(index + 1)]), 0) / count
  const bendOf = (right: readonly Vec[]) => {
    let bend = right.map((r, index) => dot(sub(ahead[wrap(index + 1)], ahead[wrap(index - 1)]), r) / (2 * step))
    for (let round = 0; round < 6; round += 1) {
      bend = bend.map((b, index) => b * 0.5 + (bend[wrap(index - 1)] + bend[wrap(index + 1)]) * 0.25)
    }
    return bend
  }

  const flat = frame(points.map((p) => p.up))
  const lean = bendOf(flat.right)
  // Leaning into the bends, everywhere the road is not already doing something of its own.
  let banked: Vec[] = flat.up.map((u, index) => (points[index].stunt ? u : along(u, flat.right[index], lean[index] * BANK)))
  for (let round = 0; round < 8; round += 1) {
    banked = banked.map((u, index) => unit(along(along(scale(u, 0.5), banked[wrap(index - 1)], 0.25), banked[wrap(index + 1)], 0.25)))
  }
  const { up, right } = frame(banked)
  return { length: step * count, step, count, at, ahead, up, right, bend: bendOf(right), stunt: points.map((p) => p.stunt) }
}

function evenPoints(line: readonly Point[]): Point[] {
  const reach = [0]
  for (let index = 0; index < line.length; index += 1) {
    reach.push(reach[index] + gap(line[index].at, line[(index + 1) % line.length].at))
  }
  const total = reach[line.length]
  const count = Math.round(total / STEP)
  const out: Point[] = []
  let at = 0
  for (let index = 0; index < count; index += 1) {
    const want = (index / count) * total
    while (reach[at + 1] < want) at += 1
    out.push(blend(line[at], line[(at + 1) % line.length], (want - reach[at]) / (reach[at + 1] - reach[at] || 1)))
  }
  return out
}

function settle(line: readonly Point[]): Point[] {
  const n = line.length
  return line.map((p, index) => {
    const around = blend(line[(index - 1 + n) % n], line[(index + 1) % n], 0.5)
    return { ...blend(p, around, 0.5), stunt: p.stunt }
  })
}

/** A place on the road, in the world: metres along, metres right of the middle, metres off the tarmac. */
export type Spot = { at: Vec; ahead: Vec; up: Vec; right: Vec; bend: number; climb: number }

export function spotAt(road: Road, s: number, x = 0, lift = 0): Spot {
  const { count, step } = road
  const where = (((s / step) % count) + count) % count
  const a = Math.floor(where) % count
  const b = (a + 1) % count
  const t = where - Math.floor(where)
  const ahead = unit(lerp(road.ahead[a], road.ahead[b], t))
  const rough = lerp(road.up[a], road.up[b], t)
  const up = unit(along(rough, ahead, -dot(rough, ahead)))
  const right = cross(ahead, up)
  return {
    at: along(along(lerp(road.at[a], road.at[b], t), right, x), up, lift),
    ahead,
    up,
    right,
    bend: road.bend[a] + (road.bend[b] - road.bend[a]) * t,
    climb: ahead[1],
  }
}

const lerp = (a: Vec, b: Vec, t: number): Vec => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]

/** Only the turn at a place; what a car needs sixty times a second, without building a whole `Spot`. */
export function bendAt(road: Road, s: number): number {
  const where = (((s / road.step) % road.count) + road.count) % road.count
  const a = Math.floor(where) % road.count
  return road.bend[a] + (road.bend[(a + 1) % road.count] - road.bend[a]) * (where - Math.floor(where))
}

export const climbAt = (road: Road, s: number): number =>
  road.ahead[Math.floor((((s / road.step) % road.count) + road.count) % road.count) % road.count][1]

/** How far ahead `to` is of `from` going the short way round; negative if it is behind. */
export function apart(length: number, from: number, to: number): number {
  const d = (((to - from) % length) + length) % length
  return d > length / 2 ? d - length : d
}

export { UP }
