import { CARDS, CRIMES, PARDONS, SENTENCES } from '../cases'
import { between, HAND, LEAST, personOf, present, type Court, type Person } from './court'
import { pick, shuffled, upTo } from './random'
import { acquitted, counts, earned, pitiable, tops } from './tally'

/** From one case to the next: who is accused, of what, and how each one is closed. */
export const TIMES = { charge: 7, writing: 75, note: 30, voting: 35, verdict: 18 } as const

/** With few people everybody stands trial twice, or the evening is over before the soup. */
const lapsFor = (many: number): number => (many <= 4 ? 2 : 1)

export function begin(court: Court): boolean {
  if (!between(court) || present(court).length < LEAST) return false
  court.people = present(court).map((one) => ({ ...one, seated: false, score: 0, accused: 0, hand: [], pitied: 0 }))
  court.serial += 1
  court.laps = lapsFor(court.people.length)
  court.best = null
  court.trial = null
  return nextCase(court)
}

/** Whoever has stood trial least, in the order they sat down. */
function nextAccused(court: Court): Person | null {
  const due = present(court).filter((one) => one.accused < court.laps)
  return due.length === 0 ? null : due.reduce((first, one) => (one.accused < first.accused ? one : first))
}

/** Cases still to come after this one. */
export const casesLeft = (court: Court): number =>
  // Whoever is still watching will stand trial once, however many times round the others go.
  present(court).reduce((sum, one) => sum + Math.max(0, court.laps - Math.max(one.accused, one.seated ? 0 : court.laps - 1)), 0)

export function nextCase(court: Court): boolean {
  const { trial } = court
  for (const person of court.people) {
    // Somebody who came in halfway stands trial once, like the others will from here.
    if (person.here && !person.seated && trial) person.accused = Math.max(person.accused, court.laps - 1)
    person.seated = person.here
  }
  const accused = nextAccused(court)
  if (!accused) {
    Object.assign(court, { phase: 'done', left: 0 })
    return false
  }
  accused.accused += 1
  court.trial = {
    no: (trial?.no ?? 0) + 1, crime: freshCrime(court), accused: accused.id, excuses: [], shown: 0, votes: [], plays: [], late: false, seen: [], sorry: '', gift: '', words: 0,
  }
  Object.assign(court, { phase: 'charge', left: TIMES.charge })
  return true
}

function freshCrime(court: Court): number {
  if (court.used.length >= CRIMES.length) court.used = []
  const open = CRIMES.map((_, index) => index).filter((index) => !court.used.includes(index))
  const crime = pick(court, open)
  court.used.push(crime)
  return crime
}

/** Read out in an order that says nothing about who was quickest. */
export function readOut(court: Court): void {
  const trial = court.trial!
  trial.excuses = shuffled(court, trial.excuses)
  // Nobody said a word: straight to a very short verdict.
  if (trial.excuses.length === 0) return close(court)
  Object.assign(court, { phase: 'reading', left: readingTime(trial.excuses[0].text) })
}

/** Long enough to read, once, at the speed of somebody holding a drink. */
export const readingTime = (text: string): number => 2.4 + text.length * 0.045

/** The verdict: points, one act of pity, and a sentence. */
export function close(court: Court): void {
  const trial = court.trial!
  const sorry = personOf(court, pitiable(court, trial))
  for (const person of court.people) person.score += earned(trial, person.id)
  keepBest(court)
  if (sorry) {
    trial.sorry = sorry.id
    sorry.pitied += 1
    const missing = CARDS.filter((card) => !sorry.hand.includes(card))
    // A card for a case that will never come is worth nothing, and that is not pity.
    if (casesLeft(court) === 0 || sorry.hand.length >= HAND) sorry.score += 1
    else sorry.hand.push((trial.gift = pick(court, missing)))
  }
  trial.words = upTo(court, acquitted(trial) ? PARDONS.length : SENTENCES.length)
  Object.assign(court, { phase: 'verdict', left: TIMES.verdict })
}

function keepBest(court: Court): void {
  const trial = court.trial!
  const [top] = tops(trial)
  if (top === undefined) return
  const votes = counts(trial)[top]
  if (votes <= (court.best?.votes ?? 0)) return
  const excuse = trial.excuses[top]
  court.best = { ...excuse, votes, crime: trial.crime, name: personOf(court, excuse.by)?.name ?? 'SOMEBODY' }
}
