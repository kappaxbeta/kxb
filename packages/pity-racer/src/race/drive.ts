import { apart, bendAt, climbAt, PAD_LONG, PAD_WIDE, type Course } from '../track'
import type { Car } from './car'
import type { Cue } from './cues'

/**
 * How a car moves, in road coordinates.
 *
 * The road turns under the car: in a right-hand bend the nose drifts left
 * against the road unless somebody steers, and that is all the cornering force
 * there is. It feels like one, it cannot tunnel through anything, and upside
 * down in a looping it is exactly the same sum.
 *
 * Half of every bend is steered for you. Without that a thumb on glass is
 * correcting all the time; with all of it there would be nothing to do.
 */

export const TOP = 52
const BOOSTED = 1.42
const STEER = 1.95
const HELPED = 0.5
const CAR_WIDE = 1.15
/** Seconds of sliding until each spark, and the boost each is worth. */
export const SPARKS = [
  { after: 0.75, boost: 0.7 },
  { after: 1.65, boost: 1.35 },
] as const

export const sparkOf = (charge: number): number => (charge >= SPARKS[1].after ? 2 : charge >= SPARKS[0].after ? 1 : 0)

export function push(car: Car, seconds: number): void {
  car.boost = Math.max(car.boost, seconds)
}

/** One step. `pull` is how much of full speed this car is allowed: pace, and a bot's skill. */
export function drive(car: Car, course: Course, pull: number, dt: number, cues: Cue[]): void {
  const { road } = course
  const { wheel } = car
  const bend = bendAt(road, car.s)
  const spinning = car.spin > 0

  // --- how fast ---
  const fast = car.star > 0 || car.boost > 0
  const top = TOP * pull * (car.dazed > 0 ? 0.62 : 1) * (car.star > 0 ? 1.24 : 1) * (car.boost > 0 ? BOOSTED : 1)
  if (spinning) car.speed *= Math.exp(-2.1 * dt)
  else if (wheel.brake) car.speed = Math.max(0, car.speed - 48 * dt)
  else if (wheel.gas || fast) {
    if (car.speed < top) car.speed += (fast ? 62 : 27 * (1.12 - car.speed / top)) * dt
  } else car.speed *= Math.exp(-0.55 * dt)
  if (car.speed > top) car.speed += (top - car.speed) * Math.min(1, 1.9 * dt)
  // Uphill costs and downhill pays, but nobody ever rolls back down a looping.
  const climb = climbAt(road, car.s)
  car.speed = Math.max(0, car.speed - climb * 8 * dt)
  if (climb > 0.35 && car.speed < 17) car.speed = 17

  // --- which way ---
  const steer = spinning ? 0 : Math.max(-1, Math.min(1, wheel.steer))
  const grip = Math.min(1, car.speed / 14)
  slide(car, steer, spinning, dt, cues)
  const turn = car.sliding !== 0 ? car.sliding * 1.25 + steer * 1.15 : steer * STEER
  car.nose += (turn * grip - bend * car.speed * (1 - (car.sliding !== 0 ? 0.25 : HELPED))) * dt
  car.nose -= car.nose * (car.sliding !== 0 ? 0.9 : Math.abs(steer) < 0.05 ? 3.4 : 1.5) * dt
  car.nose = Math.max(-0.85, Math.min(0.85, car.nose))
  const leanTo = car.sliding !== 0 ? car.sliding * 0.55 + steer * 0.15 : steer * 0.2
  car.lean += (leanTo - car.lean) * Math.min(1, 9 * dt)

  // --- and there it goes; a slide carries wide of where the nose points ---
  const going = car.nose - car.sliding * 0.16
  car.x += car.speed * Math.sin(going) * dt
  const inside = Math.max(0.7, 1 - bend * car.x)
  const before = car.s
  car.s += ((car.speed * Math.cos(going)) / inside) * dt

  rails(car, course.width / 2 - CAR_WIDE, dt, cues)
  pads(car, course, before, cues)

  for (const clock of ['boost', 'spin', 'safe', 'star', 'dazed'] as const) car[clock] = Math.max(0, car[clock] - dt)
}

function slide(car: Car, steer: number, spinning: boolean, dt: number, cues: Cue[]): void {
  const wants = car.wheel.drift && !spinning && car.speed > 20
  if (car.sliding === 0) {
    if (wants && Math.abs(steer) > 0.25) {
      car.sliding = Math.sign(steer)
      car.charge = 0
      cues.push({ here: true, type: 'hop', who: car.id })
    }
    return
  }
  if (wants) {
    // Leaning into it charges faster; holding it the lazy way still gets there.
    car.charge += dt * (0.75 + 0.5 * Math.max(0, steer * car.sliding))
    return
  }
  const spark = sparkOf(car.charge)
  car.sliding = 0
  car.charge = 0
  if (spark === 0 || spinning) return
  push(car, SPARKS[spark - 1].boost)
  cues.push({ here: true, type: 'boost', who: car.id, why: 'drift' })
}

function rails(car: Car, edge: number, dt: number, cues: Cue[]): void {
  if (Math.abs(car.x) <= edge) return
  const side = Math.sign(car.x)
  const into = Math.max(0, Math.sin(car.nose) * side)
  car.x = side * edge
  if (car.nose * side > 0) car.nose *= -0.35
  car.speed *= 1 - Math.min(0.3, into * 0.5)
  car.speed -= Math.min(car.speed, 9 * dt)
  if (into > 0.05) cues.push({ here: true, type: 'bump', who: car.id, hard: Math.min(1, into * 2.5), side })
}

function pads(car: Car, course: Course, before: number, cues: Cue[]): void {
  const { length } = course.road
  for (const pad of course.pads) {
    if (Math.abs(car.x - pad.x) > PAD_WIDE / 2 + 0.9) continue
    const now = apart(length, pad.s, car.s)
    const was = apart(length, pad.s, before)
    const on = Math.abs(now) < PAD_LONG / 2 || (was < 0 && now > 0 && now - was < 20)
    if (!on || car.spin > 0) continue
    if (car.boost < 0.5) cues.push({ here: true, type: 'boost', who: car.id, why: 'pad' })
    push(car, 1.05)
  }
}
