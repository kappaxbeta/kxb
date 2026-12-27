/**
 * The boosters: what they do, and how long for.
 *
 * Three are a clock - overdrive hits twice as hard, haste runs half as fast
 * again, wings jump off nothing and fall slowly - and picking up a second one
 * while the first is running adds time rather than throwing the rest away. Two
 * are just a number: a heart is health, a shield is a layer that breaks first.
 *
 * A booster is held as *when it runs out*, not as seconds left. Nothing has to
 * count it down, so nothing can forget to.
 */

export const TIMED = ['overdrive', 'haste', 'wings'] as const
export type TimedKind = (typeof TIMED)[number]
export const BOOSTERS = [...TIMED, 'shield', 'heart'] as const
export type BoosterKind = (typeof BOOSTERS)[number]

export const MAX_HEALTH = 100
export const MAX_SHIELD = 100

export const LASTS: Record<TimedKind, number> = { overdrive: 10, haste: 13, wings: 14 }
/** However many you find, the clock never holds more than this. */
const MOST = 20

export const OVERDRIVE_DAMAGE = 2
export const HASTE_SPEED = 1.5
export const WINGS_GRAVITY = 0.5
export const WINGS_JUMPS = 2

/** Seconds before a stand has something on it again. */
export const RETURNS: Record<BoosterKind, number> = { overdrive: 35, haste: 20, wings: 20, shield: 22, heart: 15 }

export const BOOSTER_NAMES: Record<BoosterKind, string> = {
  overdrive: 'OVERDRIVE',
  haste: 'HASTE',
  wings: 'WINGS',
  shield: 'SHIELD',
  heart: 'HEART',
}

export type Boosted = { health: number; shield: number; until: Record<TimedKind, number> }

export const noBoosts = (): Record<TimedKind, number> => ({ overdrive: 0, haste: 0, wings: 0 })

export const isTimed = (kind: string): kind is TimedKind => (TIMED as readonly string[]).includes(kind)
export const isBooster = (kind: string): kind is BoosterKind => (BOOSTERS as readonly string[]).includes(kind)

export function boosted(who: Boosted, kind: TimedKind, now: number): boolean {
  return who.until[kind] > now
}

export function secondsLeft(who: Boosted, kind: TimedKind, now: number): number {
  return Math.max(0, who.until[kind] - now)
}

/** Whether there is any point picking this up. A full heart stays for somebody who needs it. */
export function wants(who: Boosted, kind: BoosterKind): boolean {
  if (kind === 'heart') return who.health < MAX_HEALTH
  if (kind === 'shield') return who.shield < MAX_SHIELD
  return true
}

export function boost(who: Boosted, kind: BoosterKind, now: number): void {
  if (kind === 'heart') who.health = Math.min(MAX_HEALTH, who.health + 50)
  else if (kind === 'shield') who.shield = Math.min(MAX_SHIELD, who.shield + 50)
  else who.until[kind] = Math.min(now + MOST, Math.max(now, who.until[kind]) + LASTS[kind])
}
