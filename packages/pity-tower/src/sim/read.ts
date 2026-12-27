import { GUESTS } from './guests'
import { HIGH, WIDE } from './land'
import type { Game } from './state'
import { TOWERS } from './towers'

const number = (raw: unknown): raw is number => typeof raw === 'number' && Number.isFinite(raw)
const record = (raw: unknown): raw is Record<string, unknown> => typeof raw === 'object' && raw !== null
const listOf = (raw: unknown, good: (one: Record<string, unknown>) => boolean): boolean => Array.isArray(raw) && raw.length <= 400 && raw.every((one) => record(one) && good(one))
const chair = (one: unknown): boolean =>
  record(one) && (one.person === null || typeof one.person === 'string') && typeof one.name === 'string' && ['mild', 'fair', 'grim'].includes(String(one.level)) && number(one.thinks) && number(one.mood)

/** A night out of somebody else's machine, or null when it is not one that could be drawn and played. */
export function readGame(raw: unknown): Game | null {
  if (!record(raw)) return null
  const plain = ['seed', 'tick', 'rng', 'coins', 'hype', 'buzz', 'lights', 'sorry', 'nextId'].every((key) => number(raw[key]))
  const chairs = Array.isArray(raw.chairs) && raw.chairs.length === 2 && raw.chairs.every(chair)
  const tricks = Array.isArray(raw.tricks) && raw.tricks.length === 2 && raw.tricks.every(number)
  const towers = listOf(raw.towers, (one) => ['id', 'x', 'y', 'level', 'wait', 'dark', 'fallen'].every((key) => number(one[key])) && Object.hasOwn(TOWERS, String(one.kind)) && [1, 2, 3].includes(one.level as number) && (one.x as number) < WIDE && (one.y as number) < HIGH)
  const guests = listOf(raw.guests, (one) => ['id', 'along', 'hp', 'full'].every((key) => number(one[key])) && (one.gate === 0 || one.gate === 1) && Object.hasOwn(GUESTS, String(one.kind)))
  const { tally } = raw
  const counted = record(tally) && ['built', 'spent', 'sent', 'fallen', 'through', 'pitied'].every((key) => number(tally[key]))
  const over = raw.winner === null || raw.winner === 0 || raw.winner === 1
  return plain && chairs && tricks && towers && guests && counted && over ? (raw as unknown as Game) : null
}
