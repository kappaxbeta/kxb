import type { Point, Spot } from '../world'
import { isBotId } from '../bots/names'
import { MAX_HEALTH, noBoosts, type TimedKind } from './boosters'
import { bodyAt, still, type Body, type Drive } from './mover'
import { newTally, type Tally } from './stats'
import type { WeaponKind } from './weapons'

/**
 * Somebody on the island: you, a bot, or a person somewhere else.
 *
 * `kind` is who decides for them. `self` and - on the client that owns them -
 * `bot` are stepped by the match here; `remote` is moved by whatever arrived
 * over the wire, and nothing local ever takes health off them (./combat).
 */

export type Who = 'self' | 'bot' | 'remote'

export type Fighter = {
  id: string
  name: string
  kind: Who
  isBot: boolean
  body: Body
  yaw: number
  pitch: number
  drive: Drive
  alive: boolean
  health: number
  shield: number
  until: Record<TimedKind, number>
  /** The found gun, if there is one, its shots, and which of the two is in the hand. */
  special: WeaponKind | null
  ammo: number
  holding: WeaponKind
  /** The clock when the gun may fire again, and whether the trigger has been let go since. */
  readyAt: number
  released: boolean
  /** The clock when they come back, if they are dead. */
  backAt: number
  /** Nothing hurts them before this: long enough to look up, over the moment they fire. */
  safeUntil: number
  /** Deaths since they last got anybody. */
  pity: number
  /** The clock when something last hurt them, and who. For the bots' tempers and the arrow on screen. */
  hurtAt: number
  hurtBy: string | null
  score: number
  deaths: number
  tally: Tally
}

export const SAFE_FOR = 1.6

export function newFighter(id: string, name: string, kind: Who, spot: Spot): Fighter {
  return {
    id,
    name,
    kind,
    isBot: isBotId(id),
    body: bodyAt(spot.x, spot.y, spot.z),
    yaw: facingMiddle(spot),
    pitch: 0,
    drive: still(),
    alive: true,
    health: MAX_HEALTH,
    shield: 0,
    until: noBoosts(),
    special: null,
    ammo: 0,
    holding: 'blaster',
    readyAt: 0,
    released: true,
    backAt: 0,
    safeUntil: 0,
    pity: 0,
    hurtAt: -99,
    hurtBy: null,
    score: 0,
    deaths: 0,
    tally: newTally(),
  }
}

/** Yaw 0 looks down -z, as three's cameras do. Arrive looking inland. */
export const facingMiddle = (spot: Point): number => Math.atan2(spot.x, spot.z)

/** Puts somebody back on the island, whole, with nothing but a blaster. */
export function arrive(fighter: Fighter, spot: Spot, now: number): void {
  Object.assign(fighter.body, bodyAt(spot.x, spot.y, spot.z))
  fighter.yaw = facingMiddle(spot)
  fighter.pitch = 0
  // Whoever is steering starts from here, not from where they were looking when they died.
  fighter.drive.yaw = fighter.yaw
  fighter.drive.pitch = 0
  fighter.alive = true
  fighter.health = MAX_HEALTH
  fighter.shield = 0
  fighter.until = noBoosts()
  fighter.special = null
  fighter.ammo = 0
  fighter.holding = 'blaster'
  fighter.readyAt = now + 0.25
  fighter.released = true
  fighter.safeUntil = now + SAFE_FOR
  fighter.hurtBy = null
}
