import { growth } from './garden'
import { PLANTS } from './plants'
import type { Village } from './state'

/** How lively the village is, and the bars it makes. A second couch counts, a first fountain counts more. */
export const BARS = [0, 110, 165, 240, 340] as const

export function liveliness(village: Village, now: number): number {
  const grown = village.plants.filter((one) => growth(one, now) >= 1)
  const out = village.things.filter((one) => one.place === 'out')
  const kinds = new Set([...grown.map((one) => one.kind), ...out.map((one) => one.kind), ...village.shapes.map((one) => one.shape)])
  const wishes = Object.values(village.granted).reduce((sum, count) => sum + count, 0)
  return grown.reduce((sum, one) => sum + (PLANTS[one.kind].tree ? 2 : 1), 0) + out.length + Math.min(60, village.shapes.length) + kinds.size * 2 + wishes * 5
}
/** One to five. */
export const barsOf = (lively: number): number => BARS.filter((least) => lively >= least).length

/** Returns the new number of bars when it has just reached one it never had. */
export function tune(village: Village, now: number): number | null {
  const bars = barsOf(liveliness(village, now))
  if (bars <= village.peak) return null
  village.peak = bars
  return bars
}
