import { FACES, faceOf, isFace } from '@kxb/pity-deck/cards'
import type { Village, Who } from './state'

/** What somebody has to show for all their card fights. */
export interface Duels {
  /** The cards they have been given, oldest first. The dull ones everybody starts with are not in here. */
  cards: string[]
  won: Partial<Record<Who, number>>
  lost: number
}
/** More than this and the good ones never come up. */
export const MOST_CARDS = 16
export const noDuels = (): Duels => ({ cards: [], won: {}, lost: 0 })

/** Cards that can be kept: not the starters, not what the crowd throws, and not flyers. */
export const keepable = (id: string): boolean => isFace(id) && !['starter', 'crowd', 'junk'].includes(faceOf(id).kind)

/** A full deck lets go of its oldest ordinary card first, and of pity only when there is nothing else. */
export function keepCard({ duel }: Village, id: string): void {
  if (!keepable(id)) return
  duel.cards.push(id)
  if (duel.cards.length <= MOST_CARDS) return
  const dull = duel.cards.findIndex((one) => faceOf(one).kind === 'plain')
  duel.cards.splice(Math.max(0, dull), 1)
}
/** What a win is worth. Neighbours who have practised have also saved up. */
export const prize = (who: Who | null, beaten: number): number => (who === null ? 30 : Math.min(120, 40 + beaten * 10))

/** Writes down how it went. Returns the bits it came with. */
export function tally(village: Village, who: Who | null, won: boolean): number {
  const { duel } = village
  if (!won) {
    duel.lost += 1
    return 0
  }
  const before = who ? (duel.won[who] ?? 0) : 0
  if (who) duel.won[who] = before + 1
  const bits = prize(who, before)
  village.bits += bits
  return bits
}
/** Three cards of a kind, for when the rules of the fight did not hand out the right ones. */
export const offerOf = (kind: 'plain' | 'sorry', roll: () => number): string[] =>
  FACES.filter((one) => one.kind === kind).map((one) => ({ id: one.id, at: roll() })).sort((a, b) => a.at - b.at).slice(0, 3).map((one) => one.id)
