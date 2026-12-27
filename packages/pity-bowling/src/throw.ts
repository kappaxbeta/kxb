import { BALL_RADIUS } from './lane'
import type { Launch } from './physics'

/**
 * How a hand becomes a ball's speed, line and spin.
 *
 * Two hands, two translations, one result. On a screen the hand is a flick:
 * how fast it went up the glass is how fast the ball goes, where it was
 * pointing at the end is the line, and how much it *curved* on the way is the
 * hook - the way you would draw a hook if somebody asked you to. In a headset
 * the hand is a hand, and the ball simply leaves it with the velocity it had,
 * plus whatever the wrist was doing.
 *
 * Both clamp. A flick is a noisy measurement of intent, and the honest answer
 * to a forty-metre-a-second swipe is a very fast ball, not a broken one.
 */

export type Sample = { t: number; x: number; y: number }

const MIN_SPEED = 3.5
const MAX_SPEED = 11

/**
 * A flick, as a throw - or null when it was not one.
 *
 * `height` is the screen's, so a flick is measured in screens per second and
 * means the same thing on a phone as on a monitor. Null when the last stretch
 * of the gesture was not upward and quick: that was somebody sliding the ball
 * along the foul line to line up, and letting go of it should leave it there.
 */
export function flick(samples: readonly Sample[], height: number, x: number): Launch | null {
  if (samples.length < 3) return null
  const last = samples[samples.length - 1]

  // The release velocity: the last tenth of a second or so, not the whole drag -
  // but always at least the step before the last. A slow phone, or one that
  // coalesces touches, can deliver the whole flick as two far-apart points,
  // and a window holding only the final one measures a speed of nothing.
  let from = samples.length - 2
  while (from > 0 && last.t - samples[from - 1].t <= 110) from -= 1
  const first = samples[from]
  const dt = Math.max(16, last.t - first.t) / 1000
  const up = (first.y - last.y) / dt / height
  const across = (last.x - first.x) / dt / height
  if (up < 0.9 || samples[0].y - last.y < height * 0.06) return null

  const speed = clamp(2.2 + up * 2.1, MIN_SPEED, MAX_SPEED)
  const angle = clamp(Math.atan2(across, up) * 0.22, -0.07, 0.07)

  // Hook from the bend: the direction of the opening third against the closing third.
  const third = Math.max(1, Math.floor(samples.length / 3))
  const opening = heading(samples[0], samples[third])
  const closing = heading(samples[samples.length - 1 - third], last)
  const spin = clamp((closing - opening) * 1.3, -1, 1)

  return {
    x,
    y: BALL_RADIUS,
    z: 0.3,
    vx: Math.sin(angle) * speed,
    vy: 0,
    vz: -Math.cos(angle) * speed,
    spin,
  }
}

/** Direction of travel from a to b on screen, 0 straight up, positive to the right. */
function heading(a: Sample, b: Sample): number {
  return Math.atan2(b.x - a.x, a.y - b.y)
}

/**
 * The same ball, thrown straight from a keyboard: a fixed, honest pace and
 * whatever hook was dialled in.
 */
export function bowlStraight(x: number, spin: number): Launch {
  return { x, y: BALL_RADIUS, z: 0.3, vx: 0, vy: 0, vz: -8, spin }
}

/**
 * Letting go in a headset.
 *
 * `velocity` is the hand's, in world metres a second, measured over the last
 * few frames. `roll` is the wrist's turn about the direction of the throw, in
 * radians a second: a bowler's hook comes from the fingers lifting through the
 * release, which a controller sees as exactly that turn, and it is the one
 * gesture people make without being told to. Sign: turning the wrist
 * anticlockwise as seen from behind - the way a right-hander's fingers go up
 * and round - hooks left, which is what it does on a real lane.
 */
export function letGo(
  at: { x: number; y: number; z: number },
  velocity: { x: number; y: number; z: number },
  roll: number,
): Launch {
  const flat = Math.hypot(velocity.x, velocity.z)
  // Arms throw harder than they think. A little slower than measured keeps a
  // big swing on the lane rather than through the back wall.
  const scale = flat > MAX_SPEED ? MAX_SPEED / flat : 1
  return {
    x: at.x,
    y: Math.max(BALL_RADIUS, at.y),
    z: at.z,
    vx: velocity.x * scale,
    vy: Math.min(velocity.y, 2),
    vz: velocity.z * scale,
    spin: clamp(roll * 0.12, -1, 1),
  }
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value))
}
