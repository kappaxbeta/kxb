import { furnish, type Box, type Pad } from './furniture'
import { moodOf, type Mood } from './mood'
import { courseName } from './name'
import { drawOutline, TIGHTEST, type Shape } from './outline'
import { between, courseCode, seeded, type Random } from './random'
import { layRoad, type Road } from './road'
import { bendRoad, loopAdvance, RUN_UP, TWIST_LONG, type Stunt } from './stunts'
import { along, dot, sub, type Vec } from './vec'

/**
 * A course, grown from a number.
 *
 * Draw an outline, find the straights in it, put loopings and corkscrews
 * there, lay the road, and then look at the result with a cold eye: if the
 * road runs through itself or bends harder than a car can, throw it away and
 * draw another from the same seed. Rejecting is far simpler than being clever,
 * and what is left never needs to be apologised for.
 */

export type Course = {
  seed: number
  code: string
  name: string
  mood: Mood
  shape: Shape
  road: Road
  /** Metres from edge to edge. */
  width: number
  loops: number
  twists: number
  pads: Pad[]
  boxes: Box[]
}

export const WIDTH = 16
const TRIES = 120
/** Room left between one piece of road and another passing by it. */
const HEADROOM = 7
const ELBOWROOM = WIDTH + 1.2

const known = new Map<number, Course>()

export function growCourse(seed: number): Course {
  const had = known.get(seed)
  if (had) return had
  const course = grow(seed)
  // One room only ever looks at a couple of courses; this is so a restart does not grow the same one again.
  if (known.size > 6) known.clear()
  known.set(seed, course)
  return course
}

/** Which try it took, for the test that asks how hard the generator is working. */
export function attempt(seed: number): { tries: number; made: Made | null } {
  for (let tries = 0; tries < TRIES; tries += 1) {
    const made = tryOnce(seeded(Math.imul(seed + 1, 2654435761) + tries * 7919), tries)
    if (made) return { tries, made }
  }
  return { tries: TRIES, made: null }
}

type Made = { shape: Shape; road: Road; stunts: Stunt[] }

function grow(seed: number): Course {
  const { made } = attempt(seed)
  // Has never happened in thousands of seeds; a course from the next number beats a crash if it does.
  if (!made) return { ...growCourse(seed + 1), seed, code: courseCode(seed) }
  const random = seeded(Math.imul(seed + 7, 40503))
  const { road, shape, stunts } = made
  return {
    seed,
    code: courseCode(seed),
    name: courseName(random, shape),
    mood: moodOf(random),
    shape,
    road,
    width: WIDTH,
    loops: stunts.filter((one) => one.kind === 'loop').length,
    twists: stunts.filter((one) => one.kind === 'twist').length,
    ...furnish(random, road),
  }
}

function tryOnce(random: Random, tries: number): Made | null {
  const { shape, points } = drawOutline(random)
  const line = startOnStraight(points)
  // Greedy at first, and easier to please the longer it goes on. Never fewer than one looping.
  const loops = Math.max(1, Math.round(between(random, 1.2, 3.4)) - Math.floor(tries / 25))
  const twists = tries > 60 ? 0 : Math.floor(between(random, 0, 2.2))
  const stunts = placeStunts(random, line, loops, twists)
  if (!stunts) return null
  const road = layRoad(bendRoad(line, STEP, stunts))
  raise(road)
  return drivable(road) && clear(road) ? { shape, road, stunts } : null
}

const STEP = 2

/** The straightness of a stretch: the most it turns away from its own middle, in radians. */
function crooked(line: readonly Vec[], from: number, long: number): number {
  const n = line.length
  const heading = (index: number) => {
    const a = line[((index % n) + n) % n]
    const b = line[(((index + 4) % n) + n) % n]
    return Math.atan2(b[2] - a[2], b[0] - a[0])
  }
  const first = Math.floor(from / STEP)
  const last = Math.floor((from + long) / STEP)
  const middle = heading(Math.round((first + last) / 2))
  let worst = 0
  for (let index = first; index <= last; index += 6) {
    const off = heading(index) - middle
    worst = Math.max(worst, Math.abs(Math.atan2(Math.sin(off), Math.cos(off))))
  }
  return worst
}

/** Turns the line round until the start is in the middle of its straightest hundred metres. */
function startOnStraight(line: Vec[]): Vec[] {
  let best = 0
  let least = Infinity
  for (let s = 0; s < line.length * STEP; s += 16) {
    const bad = crooked(line, s - 70, 130)
    if (bad < least) {
      least = bad
      best = Math.floor(s / STEP)
    }
  }
  return [...line.slice(best), ...line.slice(0, best)]
}

function placeStunts(random: Random, line: readonly Vec[], loops: number, twists: number): Stunt[] | null {
  const total = line.length * STEP
  const placed: Stunt[] = []
  const taken: [number, number][] = [
    [0, 110],
    [total - 110, total],
  ]
  const find = (long: number, bent: number): number | null => {
    const places: { from: number; bad: number }[] = []
    for (let from = 0; from + long < total; from += 14) {
      if (taken.some(([a, b]) => from < b && from + long > a)) continue
      const bad = crooked(line, from, long)
      if (bad < bent) places.push({ from, bad: bad + random() * 0.12 })
    }
    places.sort((a, b) => a.bad - b.bad)
    return places[0]?.from ?? null
  }
  for (let index = 0; index < loops; index += 1) {
    const radius = between(random, 19, 27)
    const long = RUN_UP * 2 + loopAdvance(radius)
    const from = find(long, 0.55)
    if (from === null) {
      if (index === 0) return null
      break
    }
    placed.push({ kind: 'loop', at: Math.round((from + RUN_UP) / STEP) * STEP, radius, side: random() < 0.5 ? -1 : 1 })
    taken.push([from - 30, from + long + 30])
  }
  for (let index = 0; index < twists; index += 1) {
    const from = find(TWIST_LONG, 0.7)
    if (from === null) break
    placed.push({ kind: 'twist', at: from, radius: 0, side: random() < 0.5 ? -1 : 1 })
    taken.push([from - 30, from + TWIST_LONG + 30])
  }
  return placed
}

/** Lifts the whole thing until its lowest edge is clear of the ground. */
function raise(road: Road): void {
  let low = Infinity
  road.at.forEach((p, index) => {
    low = Math.min(low, p[1] - Math.abs(road.right[index][1]) * (WIDTH / 2))
  })
  road.at = road.at.map((p) => along(p, [0, 1, 0], 7 - low))
}

const drivable = (road: Road): boolean =>
  road.bend.every((bend) => Math.abs(bend) < 1 / (TIGHTEST * 0.86)) &&
  road.ahead.every((ahead, index) => road.stunt[index] === 'loop' || nearLoop(road, index) || Math.abs(ahead[1]) < 0.42)

const nearLoop = (road: Road, index: number): boolean =>
  road.stunt[(index + 10) % road.count] === 'loop' || road.stunt[(index - 10 + road.count) % road.count] === 'loop'

/** Whether no piece of road passes through, or too close over, another. */
export function clear(road: Road): boolean {
  const { count, at, up, right, ahead, step } = road
  const skip = Math.ceil(46 / step)
  for (let a = 0; a < count; a += 2) {
    for (let b = a + skip; b < count - Math.max(0, skip - a); b += 2) {
      const between = sub(at[b], at[a])
      if (Math.abs(between[0]) > 30 || Math.abs(between[2]) > 30) continue
      // Seen from `a`: is some of `b`'s width within the box around it?
      const across = Math.abs(dot(right[b], right[a])) * (WIDTH / 2)
      const tall = Math.abs(dot(right[b], up[a])) * (WIDTH / 2)
      const long = Math.abs(dot(right[b], ahead[a])) * (WIDTH / 2)
      if (
        Math.abs(dot(between, right[a])) < WIDTH / 2 + across + (ELBOWROOM - WIDTH) &&
        Math.abs(dot(between, up[a])) < HEADROOM + tall &&
        Math.abs(dot(between, ahead[a])) < 2 * step + long
      )
        return false
    }
  }
  return true
}
