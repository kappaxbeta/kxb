import type { WeaponKind } from './weapons'
import { WEAPONS } from './weapons'

/**
 * What somebody did, counted as it happens.
 *
 * A trigger pull is one shot however many pellets left the barrel, and it hit
 * if any of them did - so a scatter's accuracy means the same as a rail's, and
 * nobody ever sees 340%.
 */

export type Tally = {
  kills: number
  deaths: number
  shots: number
  hits: number
  heads: number
  dealt: number
  taken: number
  boosters: number
  /** Kills in a row right now, and the best run of them. */
  streak: number
  bestStreak: number
  /** The farthest kill, in metres. */
  longest: number
  /** The worst the pity got. */
  mostPity: number
  by: Record<WeaponKind, number>
}

export const newTally = (): Tally => ({
  kills: 0,
  deaths: 0,
  shots: 0,
  hits: 0,
  heads: 0,
  dealt: 0,
  taken: 0,
  boosters: 0,
  streak: 0,
  bestStreak: 0,
  longest: 0,
  mostPity: 0,
  by: { blaster: 0, scatter: 0, rail: 0, lobber: 0 },
})

/** 0 to 1. Nobody who never fired is a perfect shot. */
export const accuracy = (tally: Pick<Tally, 'shots' | 'hits'>): number =>
  tally.shots === 0 ? 0 : Math.min(1, tally.hits / tally.shots)

export function countKill(tally: Tally, weapon: WeaponKind, far: number): void {
  tally.kills += 1
  tally.streak += 1
  tally.bestStreak = Math.max(tally.bestStreak, tally.streak)
  tally.longest = Math.max(tally.longest, far)
  tally.by[weapon] += 1
}

export function countDeath(tally: Tally, pity: number): void {
  tally.deaths += 1
  tally.streak = 0
  tally.mostPity = Math.max(tally.mostPity, pity)
}

/** The gun with the most kills, or none if there were none. */
export function favourite(by: Record<WeaponKind, number>): WeaponKind | null {
  const best = [...WEAPONS].sort((a, b) => by[b] - by[a])[0]
  return by[best] > 0 ? best : null
}
