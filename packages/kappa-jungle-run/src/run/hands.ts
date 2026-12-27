/**
 * What somebody wants, however they said it.
 *
 * Keys push (`steer`); a thumb points (`aim`, a place across the course).
 * Presses are latched here and taken by the next step, so a tap shorter than a
 * frame is still a jump.
 */
export interface Hands {
  steer: number
  aim: number | null
  /** Still holding on: higher jumps, and gliding. */
  hold: boolean
  jump: boolean
  duck: boolean
}

export const newHands = (): Hands => ({ steer: 0, aim: null, hold: false, jump: false, duck: false })

export function letGo(hands: Hands): void {
  Object.assign(hands, newHands())
}
