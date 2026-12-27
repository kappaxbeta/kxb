import { between, MOST, personOf, type Court } from './court'

/** People coming and going. Neither ever stops a case. */
export function enter(court: Court, id: string, name: string): void {
  const known = personOf(court, id)
  if (known) {
    known.here = true
    known.name = name
    return
  }
  if (court.people.length >= MOST) {
    // Somebody who left, and is not part of what is on the table, gives up the chair.
    const chair = court.people.findIndex((one) => !one.here && !one.seated)
    if (chair < 0) return
    court.people.splice(chair, 1)
  }
  court.people.push({ id, name, here: true, seated: false, score: 0, accused: 0, hand: [], pitied: 0 })
}

/**
 * Out of the room. Before and after a session that is the end of it; during
 * one the chair is kept warm, because on a phone "gone" is often "answering a
 * message".
 */
export function leave(court: Court, id: string): void {
  const person = personOf(court, id)
  if (!person) return
  if (court.phase === 'lobby') court.people = court.people.filter((one) => one !== person)
  else person.here = false
}

export const canBegin = (court: Court, least: number): boolean => between(court) && court.people.filter((one) => one.here).length >= least
