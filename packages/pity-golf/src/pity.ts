import { t } from './german'
import { CUP_RADIUS, type Point } from './hole'
import type { Cup } from './physics'

/**
 * The joke: the hole feels sorry for you.
 *
 * Once you have used up par without holing out, every further putt is played
 * at a cup that is a bit wider, starts pulling from a bit further away, and
 * forgives a bit more speed. Four over and it gives up on dignity altogether
 * and rolls over to wherever your ball stopped - a gimme, stroke counted.
 *
 * The score still counts every stroke. Pity makes the round end, not the
 * card look better.
 */

/** Strokes over par at which the cup comes to you. */
export const GIMME_OVER = 4

export function pityLevel(strokes: number, par: number): number {
  return Math.max(0, strokes - par + 1)
}

export function cupFor(at: Point, pity: number): Cup {
  const r = CUP_RADIUS * (1 + 0.42 * Math.min(pity, 5))
  return {
    x: at.x,
    z: at.z,
    r,
    magnet: pity > 0 ? r * (2.4 + 0.9 * pity) : 0,
    pull: 1.1 * pity,
    capture: 1.35 + 0.4 * pity,
  }
}

export function wantsGimme(strokes: number, par: number): boolean {
  return strokes >= par + GIMME_OVER
}

const SORRY = [
  '',
  'the hole noticed.',
  'the hole feels sorry for you.',
  'the hole is trying its best.',
  'the hole is basically begging.',
]

export function sorryLine(pity: number): string {
  return t.any(SORRY[Math.min(pity, SORRY.length - 1)])
}

export const GIMME_LINE = 'fine. the hole comes to you.'
export const VOID_LINE = 'the void took it. +1'

/** What a hole's score is called. */
export function scoreName(strokes: number, par: number): string {
  if (strokes === 1) return 'HOLE IN ONE'
  const over = strokes - par
  if (over <= -3) return t('ALBATROSS')
  if (over === -2) return 'EAGLE'
  if (over === -1) return 'BIRDIE'
  if (over === 0) return 'PAR'
  if (over === 1) return 'BOGEY'
  if (over === 2) return t('DOUBLE BOGEY')
  return t('PITY')
}

/** "+3", "-1", "E". */
export function relative(over: number): string {
  if (over === 0) return t('E')
  return over > 0 ? `+${over}` : `${over}`
}
