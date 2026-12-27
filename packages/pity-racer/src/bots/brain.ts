import type { Car, Race } from '../race'
import { apart, bendAt } from '../track'

/**
 * A driver with opinions: where on the road to be, and when to use what it has.
 *
 * It looks at the same road you do and turns the same wheel. It aims for the
 * inside of the next bend, leans toward boosters and boxes it can reach, and
 * goes round mines - sometimes too late, which is on purpose.
 */

export type Brain = {
  /** Where on the road it is heading for, and until when it is content with that. */
  aim: number
  thinkAt: number
  /** When it will use what it is holding. */
  useAt: number | null
  /** How far off the perfect line this one likes to be. */
  taste: number
}

export const newBrain = (random: () => number): Brain => ({ aim: 0, thinkAt: 0, useAt: null, taste: random() * 2 - 1 })

export function think(race: Race, car: Car, brain: Brain): void {
  const { course, time, random } = race
  const { wheel } = car
  if (time >= brain.thinkAt) {
    brain.thinkAt = time + 0.16 + random() * 0.16
    brain.aim = chooseLine(race, car, brain)
  }

  const bend = bendAt(course.road, car.s + car.speed * 0.12)
  const wanted = Math.atan2(brain.aim - car.x, Math.max(14, car.speed * 0.62))
  // The road's own turn, plus however far the nose is from where it should point.
  wheel.steer = Math.max(-1, Math.min(1, (bend * car.speed * 0.5) / 1.95 + (wanted - car.nose) * 3.2))
  wheel.gas = race.phase !== 'count'
  wheel.brake = false
  // Long hard bends it slides through, and gets its sparks like anybody.
  const hard = bend * car.speed
  if (car.sliding !== 0) wheel.drift = car.charge < 0.9 && hard * car.sliding > 0.45 && Math.abs(car.x) < course.width / 2 - 2.6
  else wheel.drift = Math.abs(hard) > 0.8 && Math.sign(hard) === Math.sign(wheel.steer) && car.x * hard > -40 && brain.taste > 0.1

  wheel.use = false
  if (!car.item) {
    brain.useAt = null
    return
  }
  brain.useAt ??= time + 0.7 + random() * 3.5
  if (time >= brain.useAt && worthIt(race, car)) {
    wheel.use = !car.useHeld
    if (car.item === 'triple') brain.useAt = time + 1.8
  } else if (time > brain.useAt + 9) wheel.use = !car.useHeld
}

function chooseLine(race: Race, car: Car, brain: Brain): number {
  const { course, shots, boxBack, time } = race
  const { road, pads, boxes, width } = course
  const edge = width / 2 - 2.2
  const soon = bendAt(road, car.s + car.speed * 0.9)
  let aim = Math.max(-edge, Math.min(edge, soon * 230 + brain.taste * 2.6))

  const ahead = (s: number) => apart(road.length, car.s, s)
  let nearest = 75
  const tempt = (s: number, x: number, reach: number) => {
    const off = ahead(s)
    if (off < 6 || off > nearest || Math.abs(x - car.x) > off * reach) return
    nearest = off
    aim = x
  }
  if (!car.item && car.rolling === 0) boxes.forEach((box, index) => boxBack[index] <= time + 0.4 && tempt(box.s, box.x, 0.16))
  for (const pad of pads) tempt(pad.s, pad.x, 0.13)

  for (const shot of shots) {
    if (shot.kind !== 'mine') continue
    const off = ahead(shot.s)
    if (off > 4 && off < 42 && Math.abs(shot.x - car.x) < 2.4) aim = shot.x > 0 ? shot.x - 4.5 : shot.x + 4.5
  }
  for (const other of race.cars.values()) {
    const off = other.s - car.s
    if (other === car || off < 1 || off > 13 || Math.abs(other.x - aim) > 2 || other.speed > car.speed + 2) continue
    aim = other.x > 0 ? other.x - 3 : other.x + 3
  }
  return Math.max(-edge, Math.min(edge, aim))
}

function worthIt(race: Race, car: Car): boolean {
  const inFront = (reach: number, wide: number) =>
    [...race.cars.values()].some((other) => other !== car && other.s > car.s + 6 && other.s < car.s + reach && Math.abs(other.x - car.x) < wide)
  switch (car.item) {
    case 'pulse':
      return inFront(60, 2.4)
    case 'seeker':
      return inFront(170, 99)
    case 'mine':
      return [...race.cars.values()].some((other) => other.s < car.s - 5 && other.s > car.s - 45)
    case 'nitro':
    case 'triple':
      return car.boost <= 0 && Math.abs(bendAt(race.course.road, car.s + 30)) < 0.013
    default:
      return true
  }
}
