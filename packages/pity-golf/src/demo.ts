import { DRAG, MAX_SPEED, ROLL } from './physics'
import { putt, type Session } from './session'
import { nearestSample } from './shape'

/**
 * The cover's golfer: not good, not hopeless.
 *
 * It aims a few metres up the fairway (or at the cup once it is close),
 * works out how hard to hit for that distance on flat carpet, and then wobbles
 * the aim a little - so the cover shows bounces, lip-outs and now and then
 * the hole taking pity, which is the whole pitch.
 */

/** How far a ball launched at `speed` rolls on the flat: ∫ v dv / (ROLL + DRAG v). */
function flatRoll(speed: number): number {
  return speed / DRAG - (ROLL / (DRAG * DRAG)) * Math.log(1 + (DRAG * speed) / ROLL)
}

function speedFor(distance: number): number {
  let low = 0.35
  let high = MAX_SPEED
  for (let round = 0; round < 30; round += 1) {
    const middle = (low + high) / 2
    if (flatRoll(middle) < distance) low = middle
    else high = middle
  }
  return (low + high) / 2
}

/** launchSpeed, inverted. */
function powerFor(speed: number): number {
  return Math.min(1, Math.max(0.02, (speed - 0.35) / (MAX_SPEED - 1)) ** (1 / 1.6))
}

export function demoPutt(session: Session): void {
  const { ball, hole, cupAt } = session
  const toCup = Math.hypot(cupAt.x - ball.x, cupAt.z - ball.z)
  const here = nearestSample(hole, ball.x, ball.z)
  const target = toCup < 4.5 ? cupAt : hole.path[Math.min(hole.cupAt, here + 24)]
  const distance = Math.hypot(target.x - ball.x, target.z - ball.z) * (toCup < 4.5 ? 1.2 : 1)
  const angle = Math.atan2(target.z - ball.z, target.x - ball.x) + (Math.random() - 0.5) * 0.14
  putt(session, Math.cos(angle), Math.sin(angle), powerFor(speedFor(distance)))
}
