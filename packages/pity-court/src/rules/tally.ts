import { hasPlayed, playing, type Court, type Trial } from './court'

/** Counting. Everything here is worked out again wherever it is needed, so there is no total to get out of step. */
const weight = (trial: Trial, id: string): number => (hasPlayed(trial, id, 'tissues') ? 2 : 1)

/** Votes for each excuse, tears and mothers included. */
export function counts(trial: Trial): number[] {
  const all = trial.excuses.map(() => 0)
  for (const vote of trial.votes) if (vote.for in all) all[vote.for] += weight(trial, vote.by)
  for (const play of trial.plays) {
    if (play.card !== 'mum') continue
    const hers = trial.excuses.findIndex((one) => one.by === play.by)
    if (hers >= 0) all[hers] += 1
  }
  return all
}

/** Votes for each person: two excuses are still one person. */
export function votesOf(trial: Trial): Map<string, number> {
  const all = new Map<string, number>()
  counts(trial).forEach((votes, index) => {
    const { by } = trial.excuses[index]
    all.set(by, (all.get(by) ?? 0) + votes)
  })
  return all
}

/** The best loved excuses, or none if nobody loved any. */
export function tops(trial: Trial): number[] {
  const all = counts(trial)
  const most = Math.max(0, ...all)
  return most === 0 ? [] : all.flatMap((votes, index) => (votes === most ? [index] : []))
}

/** Talked their own way out: the accused wrote the best one, and nobody else's was as good. */
export const acquitted = (trial: Trial): boolean => {
  const best = tops(trial)
  return best.length > 0 && best.every((index) => trial.excuses[index].by === trial.accused)
}

export const ACQUITTAL = 1

/** Points somebody takes home from this case. */
export function earned(trial: Trial, id: string): number {
  const votes = votesOf(trial).get(id) ?? 0
  return votes * (hasPlayed(trial, id, 'damages') ? 2 : 1) + (id === trial.accused && acquitted(trial) ? ACQUITTAL : 0)
}

/**
 * Whoever wrote the least loved excuse. Of several, the one with the fewest
 * points, because that is who needs it. Somebody who wrote nothing gets
 * nothing: otherwise the best way to be pitied would be not to play.
 */
export function pitiable(court: Court, trial: Trial): string {
  const votes = votesOf(trial)
  const least = Math.min(...votes.values())
  const down = playing(court).filter((one) => votes.get(one.id) === least)
  // One excuse alone has not lost to anybody.
  if (votes.size < 2 || down.length === 0) return ''
  return down.reduce((lowest, one) => (one.score < lowest.score ? one : lowest)).id
}
