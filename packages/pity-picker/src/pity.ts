import { t, type Said } from './german'

/**
 * The joke: the glitches feel bad about catching you.
 *
 * Pity golf widens the cup, pity bowling raises the bumpers; here every catch
 * in a maze makes the chase a little kinder, and says so.
 *
 * - Caught once, they slow down.
 * - Twice, the maze leans in: shards near you come to you, and you are quicker.
 * - Three times, they stop hunting. They wander their corners, and if they
 *   find themselves next to you anyway, they look the other way.
 *
 * It resets with every new maze - a maze that has never met you has nothing to
 * feel sorry about - and it never touches the score. Pity gets you to the next
 * maze; it does not make the number bigger.
 */

export interface Mercy {
  /** Multiplies every glitch's speed. */
  glitchSpeed: number
  /** Multiplies the picker's. */
  pickerSpeed: number
  /** Tiles: shards this close fly to the picker. 0 is "you have to touch them". */
  magnet: number
  /** No hunting, only wandering - and turning away when close. */
  shy: boolean
  /** Extra seconds on every prism. */
  prismBonus: number
}

export function mercyFor(caught: number): Mercy {
  const c = Math.min(caught, 3)
  return {
    glitchSpeed: 1 - 0.12 * c,
    pickerSpeed: c >= 2 ? 1.08 : 1,
    magnet: c >= 2 ? 1.7 : 0,
    shy: c >= 3,
    prismBonus: c,
  }
}

const SORRY: readonly (Said | '')[] = [
  '',
  'the glitches feel bad.',
  'the maze is rooting for you.',
  'they don’t want to catch you anymore.',
]

export function sorryLine(caught: number): string {
  return t.any(SORRY[Math.min(caught, SORRY.length - 1)])
}

/** What the mercy does, in three words, for the pill under the score. */
const SHORT: readonly (Said | '')[] = ['', 'slower glitches', 'shard magnet', 'shy glitches']

export function mercyShort(caught: number): string {
  return t.any(SHORT[Math.min(caught, SHORT.length - 1)])
}

export function verdict(score: number, mazes: number, caught: number): string {
  if (mazes >= 3) return t('the maze ran out of ideas before you did.')
  if (mazes >= 1 && caught === 0) return t('not one catch. the glitches are filing a complaint.')
  if (mazes >= 1) return t('picked clean. pity helped. pity always helps.')
  if (score > 1500) return t('so close. the glitches are sorry, honestly.')
  return t('the glitches would like to apologise.')
}
