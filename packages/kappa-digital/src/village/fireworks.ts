import type { Place } from './state'

/** A firework somebody has set down: where, when, and which one it will turn out to be. Everything else follows from the time. */
export interface Rocket {
  id: number
  place: Place
  x: number
  y: number
  z: number
  /** When the fuse was lit, in milliseconds. */
  at: number
  seed: number
}
/** Seconds: the fuse, the way up, and the colours. */
export const FUSE = 1.1
export const RISE = 0.9
export const BLOOM = 2.6
export const lastsUntil = (rocket: Rocket): number => rocket.at + (FUSE + RISE + BLOOM) * 1000
/** Indoors there is a ceiling, and the club has asked nicely. */
export const peakOf = (place: Place, seed: number): number => (place === 'out' ? 4 + (seed % 5) * 0.3 : 2.5)
/** One at a time from one pair of hands: this long between two, in milliseconds. */
export const REST = 700
/** And no more than this many in the air, whoever lit them. */
export const MOST_ROCKETS = 8
