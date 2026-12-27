import { FACES, OPENERS, type Card } from '../cases'
import { clean } from './clean'
import { GAGGED, hasPlayed, LETTERS, personOf, playing, type Court } from './court'
import { shuffled } from './random'

/** Playing a sympathy card: what has to happen at once. What it is worth later is ./tally and ./step. */
export const canPlay = (court: Court, id: string, card: Card): boolean => {
  const { trial, phase } = court
  const person = personOf(court, id)
  if (!trial || !person?.seated || !person.hand.includes(card) || hasPlayed(trial, id, card)) return false
  // Time that is already extra cannot be made longer, or fuller.
  if (phase !== FACES[card].when || (phase === 'writing' && trial.late)) return false
  return card !== 'gag' || leader(court, id) !== null
}

/** Whoever is ahead, not counting whoever is asking. Nobody is while nobody has a point. */
export function leader(court: Court, but: string): string | null {
  const others = playing(court).filter((one) => one.id !== but && one.score > 0)
  if (others.length === 0) return null
  return others.reduce((first, one) => (one.score > first.score ? one : first)).id
}

export function play(court: Court, id: string, card: Card): boolean {
  if (!canPlay(court, id, card)) return false
  const { trial } = court
  const person = personOf(court, id)!
  person.hand.splice(person.hand.indexOf(card), 1)
  const at = card === 'gag' ? leader(court, id)! : ''
  trial!.plays.push({ by: id, card, at })
  // Whatever they had already said, the court stops listening at the fortieth letter.
  if (at) for (const excuse of trial!.excuses) if (excuse.by === at) excuse.text = clean(excuse.text, GAGGED)
  return true
}

/** How many letters somebody has. */
export const lettersFor = (court: Court, id: string): number => (court.trial?.plays.some((one) => one.card === 'gag' && one.at === id) ? GAGGED : LETTERS)
export const excusesFor = (court: Court, id: string): number => (court.trial && hasPlayed(court.trial, id, 'twice') ? 2 : 1)
/** Whether somebody may write now: in extra time only whoever it is for. */
export const mayWrite = (court: Court, id: string): boolean => {
  const { trial, phase } = court
  if (!trial || phase !== 'writing' || !personOf(court, id)?.seated) return false
  return !trial.late || hasPlayed(trial, id, 'note')
}

/** What the lawyer whispers: always the same three to the same person in the same case, so a reload is not a new lawyer. */
export function openersFor(court: Court, id: string): string[] {
  let rng = court.serial * 977 + (court.trial?.no ?? 0) * 131
  for (const letter of id) rng = (rng * 31 + letter.charCodeAt(0)) >>> 0
  return shuffled({ rng }, OPENERS).slice(0, 3)
}
