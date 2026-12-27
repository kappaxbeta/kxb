/**
 * What a gamepad's sticks and trigger are doing to the body in this level.
 *
 * Written by the sheet in ./pad-sheet when the pad moves, read by the frame loops
 * in ../player and ../simulation. Only these: every other button is a keystroke,
 * so tap-versus-hold and every rule about when a key counts stay decided once.
 * Which device it is, and its dead zones, are `@kxb/gamepad`'s.
 *
 * One of these and not one per scene, because there is one pad and whichever
 * scene has it is the only one writing.
 */
import { NO_PUSH, type Push } from '@/app/xp/_runtime/input/touch'

export interface PadHands {
  /** The left stick. Never a sprint: that is a button. */
  push: Push
  /** The right stick, eased, -1..1. Right and *down* are positive. */
  lookX: number
  lookY: number
  /** The trigger is down. */
  fire: boolean
  /** A joystick: one stick, so behind a camera that follows it has to turn as well as walk. */
  single: boolean
}

export const NO_PAD: Readonly<PadHands> = { push: NO_PUSH, lookX: 0, lookY: 0, fire: false, single: false }
export const padHands: PadHands = { ...NO_PAD }

/** Squared, so the middle of the throw is for aiming. The walk has it too, for `stickAt`'s reason. */
const eased = (x: number, y: number): { x: number; y: number } => {
  const far = Math.min(1, Math.hypot(x, y))
  return { x: x * far, y: y * far }
}

export function walkWith(x: number, y: number): void {
  const at = eased(x, y)
  // `+ 0` for the negative zero, as in `pushFrom`.
  padHands.push = { inputX: at.x, inputZ: -at.y + 0, sprint: false }
}

export function lookWith(x: number, y: number): void {
  const at = eased(x, y)
  padHands.lookX = at.x
  padHands.lookY = at.y
}
