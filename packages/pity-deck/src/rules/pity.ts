import { ofKind, type PityKind } from '../cards'
import { some } from './random'
import type { Run, Sorry } from './state'
import { rivalOf } from './rival-turn'

/**
 * The joke, which in this one is the game.
 *
 * A loss gives you a card no win could. Which one depends on how badly it
 * went: the healthier the rival still is, the worse it feels about it. That
 * would make lying down on the first turn always right, so there is a price on
 * the other side - a rival keeps half of the damage you did, and is that much
 * easier next time. A loss pays in pity or in bruises, and mostly in a bit of
 * both.
 */

/** By act, then by how sorry it is. A plastic palm only has so much to give. */
const GIVES: Record<1 | 2 | 3, readonly [PityKind, PityKind, PityKind]> = {
  1: ['sorry', 'sorry', 'so-sorry'],
  2: ['sorry', 'so-sorry', 'heartbroken'],
  3: ['so-sorry', 'heartbroken', 'heartbroken'],
}

/** How sorry the rival would be if you lost right now. */
export function sorryNow(run: Run): Sorry {
  const { them } = run.fight
  const left = them.hp / them.max
  return left > 0.7 ? 2 : left > 0.35 ? 1 : 0
}

export const giftNow = (run: Run): PityKind => GIVES[rivalOf(run).act][sorryNow(run)]

export function pityOffer(run: Run): string[] {
  return some(run, ofKind(giftNow(run)), 3).map((face) => face.id)
}

/** What the rival has left the next time you meet: half of the damage stays. */
export function bruised(run: Run): number {
  const { them } = run.fight
  return Math.max(1, Math.ceil(them.hp + (run.left - Math.min(run.left, them.hp)) / 2))
}
