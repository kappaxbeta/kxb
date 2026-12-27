import type { Car } from '../race'
import type { Row } from './wire'

/**
 * A car somebody else is driving, drawn where it *is* rather than where it was.
 *
 * A shooter plays other people back a sixth of a second late, so it always has
 * two packets to go between. In a race that is nine metres, and both drivers
 * would see themselves in front. So this guesses forward instead - on a road,
 * where a car can only really go along, the guess is a good one - and slides
 * off its mistakes rather than jumping.
 */

/** Longest guess, in seconds. After that the car waits to be heard from. */
const FURTHEST = 0.8

export type Follow = { row: Row; sent: number; offset: number; across: number }

export function hear(was: Follow | undefined, sent: number, heard: number, row: Row): Follow | null {
  // A clock that ran backwards a long way is somebody who reloaded; anything a little old is just late.
  const fresh = !was || was.sent - sent > 2
  if (!fresh && sent <= was.sent) return null
  const offset = fresh ? heard - sent : Math.min(was.offset, heard - sent)
  const across = fresh ? 0 : Math.max(-12, Math.min(12, (row.x - was.row.x) / Math.max(0.05, sent - was.sent)))
  return { row, sent, offset, across }
}

export function chase(car: Car, follow: Follow, heardNow: number, dt: number, edge: number): void {
  const { row } = follow
  const age = Math.max(0, Math.min(FURTHEST, heardNow - follow.offset - follow.sent))
  const s = row.s + row.speed * age
  const x = Math.max(-edge, Math.min(edge, row.x + follow.across * Math.min(age, 0.16)))
  if (!car.known || Math.abs(s - car.s) > 30) {
    car.s = s
    car.x = x
    car.known = true
  } else {
    car.s += row.speed * dt
    car.s += (s - car.s) * Math.min(1, dt * 7)
    car.x += (x - car.x) * Math.min(1, dt * 11)
  }
  const ease = Math.min(1, dt * 10)
  car.nose += (row.nose - car.nose) * ease
  car.lean += (row.lean - car.lean) * ease
  car.speed += (row.speed - car.speed) * ease
  for (const clock of ['boost', 'spin', 'star', 'dazed'] as const) car[clock] = Math.max(0, row[clock] - age)
}

/** The things that are simply so, the moment they are heard. */
export function believe(car: Car, row: Row): void {
  car.sliding = row.sliding
  car.charge = row.charge
  car.shield = row.shield
  car.item = row.item
  car.uses = row.uses
  car.bestLap = row.bestLap
  car.lapAt = row.lapAt
}
