import { clean } from './clean'
import { personOf, type Court } from './court'
import { excusesFor, lettersFor, mayWrite } from './play'

/** The two things everybody does in a case: hand something in, and vote. Both can be changed until time is up. */
export function handIn(court: Court, id: string, texts: readonly string[]): boolean {
  if (!mayWrite(court, id)) return false
  const trial = court.trial!
  const wanted = texts.slice(0, excusesFor(court, id)).map((text) => clean(text, lettersFor(court, id))).filter(Boolean)
  const stands = trial.excuses.filter((one) => one.by === id).map((one) => one.text)
  if (JSON.stringify(wanted) === JSON.stringify(stands)) return false
  trial.excuses = [...trial.excuses.filter((one) => one.by !== id), ...wanted.map((text) => ({ by: id, text }))]
  return true
}

export function vote(court: Court, id: string, choice: number): boolean {
  const { trial, phase } = court
  if (!trial || phase !== 'voting' || !personOf(court, id)?.seated) return false
  const excuse = trial.excuses[choice]
  // Your own is very good, and the court knows you think so.
  if (!excuse || excuse.by === id) return false
  const stands = trial.votes.find((one) => one.by === id)
  if (stands?.for === choice) return false
  if (stands) stands.for = choice
  else trial.votes.push({ by: id, for: choice })
  return true
}

export const canVote = (court: Court, id: string): boolean => court.trial?.excuses.some((one) => one.by !== id) ?? false
