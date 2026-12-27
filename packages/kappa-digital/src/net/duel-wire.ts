import { isFace } from '@kxb/pity-deck/cards'
import type { Side, Stand } from '@kxb/pity-deck/rules'

/**
 * A card fight between two players, as they tell each other about it. Whoever's
 * turn it is says how both of them stand, in full and again and again, so a
 * message that gets lost costs nothing.
 */
export const DUEL = 'kd-duel'
export type Word =
  | { does: 'dare' | 'no' | 'quit' }
  /** `card` is the last one played and `count` how many that makes, so that each is shown once. */
  | { does: 'stand'; stand: Stand; card: string | null; count: number }
/** `match` is the number whoever asked gave it. */
export type DuelWord = Word & { from: string; to: string; match: number }

type Loose = Record<string, unknown>
const loose = (raw: unknown): Loose => (raw && typeof raw === 'object' ? (raw as Loose) : {})
const whole = (value: unknown, low: number, high: number): number | null => (typeof value === 'number' && Number.isInteger(value) && value >= low && value <= high ? value : null)
const name = (value: unknown): string | null => (typeof value === 'string' && value.length > 0 && value.length < 80 ? value : null)

function readSide(raw: unknown): Side | null {
  const said = loose(raw)
  const side = { hp: whole(said.hp, 0, 200), max: whole(said.max, 1, 200), guard: whole(said.guard, 0, 999), hype: whole(said.hype, -999, 999), static: whole(said.static, 0, 999), guilt: whole(said.guilt, 0, 999) }
  return Object.values(side).includes(null) ? null : (side as Side)
}

export function readDuel(raw: unknown): DuelWord | null {
  const said = loose(raw)
  const [from, to, match] = [name(said.from), name(said.to), whole(said.match, 1, 0xffffffff)]
  if (!from || !to || match === null) return null
  if (said.does === 'dare' || said.does === 'no' || said.does === 'quit') return { from, to, match, does: said.does }
  if (said.does !== 'stand') return null
  const stand = loose(said.stand)
  const [round, count, me, them] = [whole(stand.round, 0, 9999), whole(said.count, 0, 99999), readSide(stand.me), readSide(stand.them)]
  if (round === null || count === null || !me || !them) return null
  return { from, to, match, does: 'stand', stand: { round, me, them }, count, card: typeof said.card === 'string' && isFace(said.card) ? said.card : null }
}
