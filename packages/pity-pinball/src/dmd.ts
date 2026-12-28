import { centre, DMD, measure, write } from './dmd-font'
import { numeral } from '@kxb/tongue'
import { t, type Said } from './german'
import type { Session } from './session'

/**
 * What the dot-matrix display says, frame by frame: a pure function of the
 * session, so a test could read the glass without a canvas.
 *
 * Priority, top first: a fresh message (big if it fits, two small lines if
 * it does not), then the attract loop behind the cover, then the score with
 * the ball and the multiplier over it.
 */

const MESSAGE_SECONDS = 2.6

const ATTRACT: readonly (readonly [Said, Said])[] = [
  ['PITY PINBALL', 'HYPERWAVE EDITION'],
  ['DRAIN ALL YOU LIKE', 'THE MACHINE CARES'],
  ['PRESS PLAY', 'NO COINS. NO SHAME.'],
]

function big(dots: Uint8Array, text: string, y: number): boolean {
  if (measure(text, 2) > DMD.width) return false
  centre(dots, text, y, 2)
  return true
}

export function paint(dots: Uint8Array, session: Session, attract: boolean): void {
  dots.fill(0)

  const message = session.message
  const fresh = message && session.time - message.at < MESSAGE_SECONDS
  if (message && (fresh || session.phase === 'over' || session.phase === 'drained') && !attract) {
    if (message.sub) {
      if (!big(dots, message.text, 2)) centre(dots, message.text, 6)
      centre(dots, message.sub, 22, 1, 180)
    } else if (!big(dots, message.text, 9)) {
      centre(dots, message.text, 12)
    }
    return
  }

  if (attract) {
    const page = ATTRACT[Math.floor(session.time / 3) % ATTRACT.length]
    centre(dots, t(page[0]), 6)
    centre(dots, t(page[1]), 19, 1, 170)
    return
  }

  write(dots, `BALL ${session.ball}/${session.balls}`, 1, 1, 1, 170)
  const right = session.hyperwave > 0 ? `HW ${Math.ceil(session.hyperwave)}` : `${session.multiplier}X`
  write(dots, right, DMD.width - measure(right) - 1, 1, 1, 170)
  const score = numeral(session.score)
  if (!big(dots, score, 14)) centre(dots, score, 18)
}
