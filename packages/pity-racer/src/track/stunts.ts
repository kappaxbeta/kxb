import { along, cross, ease, mix, sub, unit, UP, type Vec } from './vec'

/**
 * Loopings and corkscrews: where a course stops being a road.
 *
 * A looping cannot come down where it went up, or it would land on its own
 * entrance. So the road drifts to one side on the way in, crosses over at the
 * top, and comes back to its line on the way out. The circle is not a circle
 * either: it is wider at the bottom, like a real one, which also carries it
 * forward a little.
 *
 * Every point is made together with which way is up, because over the top of a
 * looping that is not something you can work out afterwards.
 */

export type Point = { at: Vec; up: Vec; stunt: 'loop' | 'twist' | null }
export type Stunt = { kind: 'loop' | 'twist'; at: number; radius: number; side: number }

/** Metres sideways between the way in and the way out. Wider than the road. */
const APART = 20
/** Metres of road spent drifting over, on each side. */
export const RUN_UP = 72
const TEARDROP = 0.4
export const TWIST_LONG = 170

/** How far along its own line a looping gets, for all that road. */
export const loopAdvance = (radius: number): number => TEARDROP * Math.PI * radius

const PIECES = 96

export function bendRoad(line: readonly Vec[], step: number, stunts: readonly Stunt[]): Point[] {
  const n = line.length
  const point = (index: number) => line[((index % n) + n) % n]
  const ahead = (index: number) => unit(sub(point(index + 3), point(index - 3)))
  const flatAhead = (index: number): Vec => {
    const [x, , z] = ahead(index)
    return unit([x, 0, z])
  }

  const out: Point[] = []
  for (let index = 0; index < n; index += 1) {
    const s = index * step
    const loop = stunts.find((one) => one.kind === 'loop' && s >= one.at - RUN_UP && s < one.at + loopAdvance(one.radius) + RUN_UP)
    const twist = stunts.find((one) => one.kind === 'twist' && s >= one.at && s < one.at + TWIST_LONG)

    if (twist) {
      const roll = ease((s - twist.at) / TWIST_LONG) * Math.PI * 2 * twist.side
      const forward = ahead(index)
      const right = unit(cross(forward, UP))
      const up = cross(right, forward)
      out.push({
        at: point(index),
        up: along([up[0] * Math.cos(roll), up[1] * Math.cos(roll), up[2] * Math.cos(roll)], right, Math.sin(roll)),
        stunt: 'twist',
      })
      continue
    }
    if (!loop) {
      out.push({ at: point(index), up: UP, stunt: null })
      continue
    }

    const from = loop.at
    const to = loop.at + loopAdvance(loop.radius)
    const right = cross(flatAhead(index), UP)
    if (s < from) {
      const over = -ease((s - (from - RUN_UP)) / RUN_UP) * (APART / 2) * loop.side
      out.push({ at: along(point(index), right, over), up: UP, stunt: null })
      // The last point before it leaves the ground: the whole looping goes in here.
      if (s + step >= from) out.push(...goRound(point, flatAhead, index, Math.ceil(to / step), loop))
    } else if (s >= to) {
      const over = (1 - ease((s - to) / RUN_UP)) * (APART / 2) * loop.side
      out.push({ at: along(point(index), right, over), up: UP, stunt: null })
    }
  }
  return out
}

function goRound(
  point: (index: number) => Vec,
  flatAhead: (index: number) => Vec,
  first: number,
  last: number,
  loop: Stunt,
): Point[] {
  const middle = Math.round((first + last) / 2)
  const forward = flatAhead(middle)
  const right = cross(forward, UP)
  const start = along(point(first), cross(flatAhead(first), UP), (-APART / 2) * loop.side)
  const end = along(point(last), cross(flatAhead(last), UP), (APART / 2) * loop.side)

  const path: Point[] = []
  let x = 0
  let y = 0
  for (let index = 1; index < PIECES; index += 1) {
    const angle = (index / PIECES) * Math.PI * 2
    const half = angle - Math.PI / PIECES
    const long = loop.radius * (1 + TEARDROP * Math.cos(half)) * ((Math.PI * 2) / PIECES)
    x += Math.cos(half) * long
    y += Math.sin(half) * long
    const over = ((angle - Math.sin(angle)) / (Math.PI * 2)) * APART * loop.side
    path.push({
      at: along(along(along(start, forward, x), UP, y), right, over),
      up: along([forward[0] * -Math.sin(angle), 0, forward[2] * -Math.sin(angle)], UP, Math.cos(angle)),
      stunt: 'loop',
    })
  }
  // It was drawn on a straight and the road is not quite one, so it is leaned until it lands on the way out.
  const landed = along(along(start, forward, loopAdvance(loop.radius)), right, APART * loop.side)
  const miss = sub(end, landed)
  return path.map((p, index) => ({ ...p, at: along(p.at, miss, ease((index + 1) / PIECES)) }))
}

export const blend = (a: Point, b: Point, t: number): Point => ({
  at: mix(a.at, b.at, t),
  up: mix(a.up, b.up, t),
  stunt: t < 0.5 ? a.stunt : b.stunt,
})
