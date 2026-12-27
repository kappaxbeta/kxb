import { accuracy, type Tally } from './stats'

/**
 * Something for nearly everybody, at the end.
 *
 * Each award goes to whoever has the most of one thing, if anybody has enough
 * of it to be worth saying. One per person until they run out, so the winner
 * does not also collect the consolation prizes.
 */

export type Entry = { id: string; tally: Tally }
export type Award = { id: string; title: string; detail: string }

type Prize = { title: string; score: (tally: Tally) => number; least: number; say: (tally: Tally) => string }

const PRIZES: readonly Prize[] = [
  {
    title: 'ON A RUN',
    score: (tally) => tally.bestStreak,
    least: 3,
    say: (tally) => `${tally.bestStreak} in a row`,
  },
  {
    title: 'LONG DISTANCE',
    score: (tally) => tally.longest,
    least: 35,
    say: (tally) => `from ${Math.round(tally.longest)} m`,
  },
  {
    title: 'STEADY HAND',
    score: (tally) => (tally.shots >= 20 ? accuracy(tally) : 0),
    least: 0.3,
    say: (tally) => `${Math.round(accuracy(tally) * 100)}% on target`,
  },
  {
    title: 'HEADHUNTER',
    score: (tally) => tally.heads,
    least: 4,
    say: (tally) => `${tally.heads} head shots`,
  },
  {
    title: 'BOOSTER HOG',
    score: (tally) => tally.boosters,
    least: 4,
    say: (tally) => `${tally.boosters} picked up`,
  },
  {
    title: 'MOST PITIED',
    score: (tally) => tally.mostPity,
    least: 3,
    say: (tally) => `${tally.mostPity} deaths, no kill`,
  },
  {
    title: 'PUNCHBAG',
    score: (tally) => tally.taken,
    least: 400,
    say: (tally) => `took ${Math.round(tally.taken)}`,
  },
]

export function awardsFor(entries: readonly Entry[]): Award[] {
  const given = new Set<string>()
  const awards: Award[] = []
  for (const prize of PRIZES) {
    const best = [...entries]
      .filter((entry) => !given.has(entry.id) && prize.score(entry.tally) >= prize.least)
      .sort((a, b) => prize.score(b.tally) - prize.score(a.tally))[0]
    if (!best) continue
    given.add(best.id)
    awards.push({ id: best.id, title: prize.title, detail: prize.say(best.tally) })
  }
  return awards
}
