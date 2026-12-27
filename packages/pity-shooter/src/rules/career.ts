import type { Tally } from './stats'
import type { WeaponKind } from './weapons'

/**
 * Every match you have finished, added up.
 *
 * Sums and bests, nothing derived: a ratio kept beside its two halves is a
 * ratio that one day disagrees with them. Where it is stored is not this
 * file's business (../play/career-store).
 */

export type Career = {
  matches: number
  wins: number
  kills: number
  deaths: number
  shots: number
  hits: number
  heads: number
  boosters: number
  dealt: number
  bestStreak: number
  longest: number
  mostKills: number
  by: Record<WeaponKind, number>
}

export const newCareer = (): Career => ({
  matches: 0,
  wins: 0,
  kills: 0,
  deaths: 0,
  shots: 0,
  hits: 0,
  heads: 0,
  boosters: 0,
  dealt: 0,
  bestStreak: 0,
  longest: 0,
  mostKills: 0,
  by: { blaster: 0, scatter: 0, rail: 0, lobber: 0 },
})

export function addMatch(career: Career, tally: Tally, won: boolean): Career {
  return {
    matches: career.matches + 1,
    wins: career.wins + (won ? 1 : 0),
    kills: career.kills + tally.kills,
    deaths: career.deaths + tally.deaths,
    shots: career.shots + tally.shots,
    hits: career.hits + tally.hits,
    heads: career.heads + tally.heads,
    boosters: career.boosters + tally.boosters,
    dealt: career.dealt + tally.dealt,
    bestStreak: Math.max(career.bestStreak, tally.bestStreak),
    longest: Math.max(career.longest, tally.longest),
    mostKills: Math.max(career.mostKills, tally.kills),
    by: {
      blaster: career.by.blaster + tally.by.blaster,
      scatter: career.by.scatter + tally.by.scatter,
      rail: career.by.rail + tally.by.rail,
      lobber: career.by.lobber + tally.by.lobber,
    },
  }
}

const count = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0

/** Whatever was in storage, as a career. Anything missing or strange is a zero, never a crash. */
export function readCareer(raw: unknown): Career {
  const from = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>
  const by = (typeof from.by === 'object' && from.by !== null ? from.by : {}) as Record<string, unknown>
  const career = newCareer()
  for (const key of Object.keys(career) as (keyof Career)[]) {
    if (key !== 'by') career[key] = count(from[key])
  }
  for (const weapon of Object.keys(career.by) as WeaponKind[]) career.by[weapon] = count(by[weapon])
  return career
}
