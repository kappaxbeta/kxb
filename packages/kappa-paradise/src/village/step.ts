import { grow } from './garden'
import type { Village } from './state'

/** The longest absence that still counts. Three days: enough for every tree, not enough to come back to a stranger's village. */
export const MOST_AWAY = 3 * 24 * 60 * 60

/** Time passing while somebody is there. */
export function step(village: Village, seconds: number): void {
  village.clock += seconds
  grow(village, seconds)
}

/**
 * Time that passed while nobody was.
 *
 * The garden gets all of it. The clock does not: coming back after a night's
 * sleep to find it is the day after next and dark is nobody's idea of a
 * welcome, so the village is at the hour it was left at.
 */
export function catchUp(village: Village, seconds: number): void {
  if (!(seconds > 0)) return
  grow(village, Math.min(seconds, MOST_AWAY))
}
