/**
 * Three jobs, for two to four people.
 *
 * Whoever is there, all three are done by somebody: two people share them out,
 * three have one each, and the fourth is a second pair of hands. When somebody
 * leaves or walks in, the jobs are dealt again so that as few people as
 * possible find themselves doing something else.
 */
export const JOBS = ['eyes', 'keys', 'hands'] as const
export type Job = (typeof JOBS)[number]
export const MOST = 4
export const LEAST = 2

const DEALS: readonly (readonly (readonly Job[])[])[] = [
  [],
  // Only ever for the few seconds before the night is called off.
  [['eyes', 'keys', 'hands']],
  [['eyes', 'keys'], ['hands']],
  [['eyes'], ['keys'], ['hands']],
  [['eyes'], ['keys'], ['hands'], ['hands']],
]

type Worker = { jobs: Job[] }

export function deal(people: readonly Worker[]): void {
  const shares = DEALS[Math.min(MOST, people.length)]
  let best: readonly (readonly Job[])[] = shares
  let most = -1
  for (const order of orders(shares)) {
    const kept = order.reduce((sum, jobs, index) => sum + jobs.filter((job) => people[index].jobs.includes(job)).length, 0)
    if (kept > most) {
      most = kept
      best = order
    }
  }
  people.forEach((one, index) => {
    one.jobs = [...best[index]]
  })
}

function orders<T>(list: readonly T[]): T[][] {
  if (list.length < 2) return [[...list]]
  return list.flatMap((one, index) => orders([...list.slice(0, index), ...list.slice(index + 1)]).map((rest) => [one, ...rest]))
}

/** Take somebody else's job, and give them yours. */
export function swap(people: readonly Worker[], who: Worker, job: Job): void {
  if (who.jobs.includes(job)) return
  const other = people.find((one) => one !== who && one.jobs.includes(job))
  if (!other) return
  const mine = who.jobs
  who.jobs = other.jobs
  other.jobs = mine
}
