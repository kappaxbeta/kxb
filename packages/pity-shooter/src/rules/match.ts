import type { Island, Spot } from '../world'
import { boost, isBooster, noBoosts, RETURNS, wants } from './boosters'
import { countLobs, pullTrigger, type Lob } from './combat'
import type { Cue } from './cues'
import { arrive, newFighter, type Fighter, type Who } from './fighter'
import { move } from './mover'
import { comfort } from './pity'
import { DEFAULTS, type Settings } from './settings'
import { newTally } from './stats'
import { ARSENAL, isWeapon } from './weapons'

/**
 * A match, and one step of it.
 *
 * Everything that is true right now, mutated in place, with no idea whether
 * anybody is drawing it or whether half the people in it are on another
 * machine. The two questions a network raises are two fields: a fighter's
 * `kind` says whether this client moves them, and `owner` says whether this
 * client keeps the clock and calls the result. Alone, both are always yes.
 *
 * `lobby` is a real phase in which bots really fight, because something has to
 * be going on behind the cover.
 */

export type Phase = 'lobby' | 'play' | 'over'

export type Match = {
  island: Island
  settings: Settings
  phase: Phase
  /** Seconds this client has been running this match. Everything timed is timed against it. */
  now: number
  endsAt: number
  /** Which match this is in this room, so a late message about the last one can be told apart. */
  serial: number
  owner: boolean
  fighters: Map<string, Fighter>
  /** For each stand, when its thing is back; anything in the past means it is there. */
  gone: number[]
  lobs: Lob[]
  winner: string | null
  cues: Cue[]
  random: () => number
}

const WEAPON_RETURNS = 18
const BACK_AFTER = 2.6
const REACH = 1.25

export function newMatch(island: Island, settings: Settings = DEFAULTS, random: () => number = Math.random): Match {
  return {
    island,
    settings,
    phase: 'lobby',
    now: 0,
    endsAt: 0,
    serial: 0,
    owner: true,
    fighters: new Map(),
    gone: island.stands.map(() => 0),
    lobs: [],
    winner: null,
    cues: [],
    random,
  }
}

export const ownedHere = (fighter: Fighter): boolean => fighter.kind !== 'remote'

/** Everything since the last time somebody asked. */
export function drainCues(match: Match): Cue[] {
  if (match.cues.length === 0) return NOTHING
  const cues = match.cues
  match.cues = []
  return cues
}
const NOTHING: Cue[] = []

/** The arrival farthest from anybody who would shoot you on it, give or take. */
export function safestSpot(match: Match, id: string): Spot {
  let best = match.island.spawns[0]
  let most = -1
  for (const spot of match.island.spawns) {
    let near = 60
    for (const other of match.fighters.values()) {
      if (other.id === id || !other.alive) continue
      near = Math.min(near, Math.hypot(other.body.x - spot.x, other.body.z - spot.z))
    }
    const score = near + match.random() * 9
    if (score > most) {
      best = spot
      most = score
    }
  }
  return best
}

export function join(match: Match, id: string, name: string, kind: Who): Fighter {
  const fighter = newFighter(id, name, kind, safestSpot(match, id))
  match.fighters.set(id, fighter)
  if (kind !== 'remote') bringIn(match, fighter)
  return fighter
}

export function leave(match: Match, id: string): void {
  match.fighters.delete(id)
}

function bringIn(match: Match, fighter: Fighter): void {
  arrive(fighter, safestSpot(match, fighter.id), match.now)
  const gift = match.phase === 'play' ? comfort(fighter, match.now) : null
  match.cues.push({ here: true, type: 'arrived', who: fighter.id, gift, pity: fighter.pity })
}

/** The whistle. Same people, clean scores, and an island nobody has picked over yet. */
export function begin(match: Match, island: Island = match.island): void {
  match.island = island
  match.phase = 'play'
  match.serial += 1
  match.winner = null
  match.endsAt = match.now + match.settings.time
  match.gone = island.stands.map(() => 0)
  match.lobs = []
  for (const fighter of match.fighters.values()) {
    fighter.score = 0
    fighter.deaths = 0
    fighter.pity = 0
    fighter.tally = newTally()
    if (ownedHere(fighter)) bringIn(match, fighter)
  }
  match.cues.push({ here: true, type: 'started' })
}

/** Best first: score, then whoever died less for it, then a name so everybody sees one order. */
export function ranked(match: Match): Fighter[] {
  return [...match.fighters.values()].sort(
    (a, b) => b.score - a.score || a.deaths - b.deaths || (a.id < b.id ? -1 : 1),
  )
}

export function finish(match: Match, winner: string | null): void {
  if (match.phase === 'over') return
  match.phase = 'over'
  match.winner = winner
  match.lobs = []
  match.cues.push({ here: true, type: 'over', winner })
}

export function step(match: Match, dt: number): void {
  match.now += dt
  for (const fighter of match.fighters.values()) {
    if (!ownedHere(fighter)) continue
    if (fighter.alive) live(match, fighter, dt)
    else if (match.now >= fighter.backAt && match.phase !== 'over') bringIn(match, fighter)
  }
  countLobs(match, dt)
  restock(match)
  if (match.owner && match.phase === 'play') {
    const [first] = ranked(match)
    if (first && first.score >= match.settings.target) finish(match, first.id)
    else if (match.now >= match.endsAt) finish(match, first && first.score > 0 ? first.id : null)
  }
}

function live(match: Match, fighter: Fighter, dt: number): void {
  const { drive } = fighter
  fighter.yaw = drive.yaw
  fighter.pitch = drive.pitch
  const what = move(match.island, fighter.body, drive, fighter, match.now, dt)
  drive.jump = false
  if (what) match.cues.push({ here: true, type: 'step', who: fighter.id, what })
  if (match.phase === 'over') return
  pullTrigger(match, fighter)
  pickUp(match, fighter)
}

function pickUp(match: Match, fighter: Fighter): void {
  for (const stand of match.island.stands) {
    if (match.gone[stand.id] > match.now) continue
    const { body } = fighter
    if ((stand.x - body.x) ** 2 + (stand.z - body.z) ** 2 > REACH * REACH || Math.abs(stand.y - body.y) > 1.6) continue
    if (isBooster(stand.kind)) {
      if (!wants(fighter, stand.kind)) continue
      boost(fighter, stand.kind, match.now)
      fighter.tally.boosters += 1
    } else if (isWeapon(stand.kind)) {
      const same = fighter.special === stand.kind
      fighter.ammo = ARSENAL[stand.kind].ammo + (same ? fighter.ammo : 0)
      fighter.special = stand.kind
      fighter.holding = stand.kind
    }
    take(match, stand.id)
    match.cues.push({ here: true, type: 'took', who: fighter.id, stand: stand.id, kind: stand.kind })
  }
}

/** Empties a stand until its thing grows back. */
export function take(match: Match, id: number): void {
  const stand = match.island.stands[id]
  if (stand) match.gone[id] = match.now + (isBooster(stand.kind) ? RETURNS[stand.kind] : WEAPON_RETURNS)
}

function restock(match: Match): void {
  match.gone.forEach((back, stand) => {
    if (back === 0 || back > match.now) return
    match.gone[stand] = 0
    match.cues.push({ here: false, type: 'returned', stand })
  })
}

/** What dying does to the one who died. The score is ./combat's business. */
export function fall(match: Match, fighter: Fighter): void {
  fighter.alive = false
  fighter.health = 0
  fighter.shield = 0
  fighter.until = noBoosts()
  fighter.backAt = match.now + BACK_AFTER
}
