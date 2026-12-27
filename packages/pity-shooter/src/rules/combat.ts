import { castIsland, type Vec } from '../world'
import { boosted, OVERDRIVE_DAMAGE } from './boosters'
import type { Impact } from './cues'
import type { Fighter } from './fighter'
import { strike } from './hitbox'
import { fall, ownedHere, type Match } from './match'
import { EYES } from './mover'
import { countDeath, countKill } from './stats'
import { ARSENAL, type Weapon, type WeaponKind } from './weapons'

/**
 * Shooting, and what comes of it.
 *
 * ---------------------------------------------------------------------------
 * The shooter says what they hit; the one who was hit takes it
 * ---------------------------------------------------------------------------
 * Boxing in this repository gives the defender the decision, and is right to:
 * a punch is slow enough to be seen coming. A bullet is not, and everybody
 * else is drawn a fifth of a second in the past, so a rule that asked the
 * victim would throw away every fair shot. So: aim is judged on the shooter's
 * screen, and health is kept by whoever owns the body. In between is a `claim`.
 *
 * It trusts the client, which is the right price in a friendly arcade and the
 * wrong one in a ranked game. There is no ranked game.
 */

export type Lob = {
  by: string
  at: Vec
  speed: Vec
  strong: boolean
  /** Seconds in the air. */
  age: number
  /** Whether this client decides what the blast does, or only draws it. */
  here: boolean
}

const FUSE = 4

export function lookingAt(yaw: number, pitch: number): Vec {
  const flat = Math.cos(pitch)
  return { x: -Math.sin(yaw) * flat, y: Math.sin(pitch), z: -Math.cos(yaw) * flat }
}

export const eyesOf = (fighter: Fighter): Vec => ({
  x: fighter.body.x,
  y: fighter.body.y + EYES,
  z: fighter.body.z,
})

/** Puts the other gun in the hand, if there is one. */
export function swap(fighter: Fighter): void {
  if (!fighter.special) return
  fighter.holding = fighter.holding === 'blaster' ? fighter.special : 'blaster'
}

export function pullTrigger(match: Match, fighter: Fighter): void {
  if (!fighter.drive.fire) {
    fighter.released = true
    return
  }
  const weapon = ARSENAL[fighter.holding]
  if (match.now < fighter.readyAt || (!weapon.auto && !fighter.released)) return
  const kind = fighter.holding
  fighter.released = false
  fighter.readyAt = match.now + weapon.wait
  fighter.safeUntil = 0
  fighter.tally.shots += 1
  const strong = boosted(fighter, 'overdrive', match.now)

  if (weapon.lob) throwLob(match, fighter, weapon, strong)
  else shoot(match, fighter, kind, weapon, strong)

  if (kind !== 'blaster') {
    fighter.ammo -= 1
    if (fighter.ammo <= 0) {
      fighter.special = null
      fighter.holding = 'blaster'
      match.cues.push({ here: true, type: 'empty', who: fighter.id })
    }
  }
}

/** The way they are looking, nudged by up to `spread` in both directions. */
function stray(match: Match, fighter: Fighter, spread: number): Vec {
  if (spread === 0) return lookingAt(fighter.yaw, fighter.pitch)
  // Squared, so a pattern is dense in the middle and thin at the edge.
  const wide = match.random() ** 0.7 * spread
  const around = match.random() * Math.PI * 2
  return lookingAt(fighter.yaw + Math.cos(around) * wide, fighter.pitch + Math.sin(around) * wide)
}

function shoot(match: Match, fighter: Fighter, kind: WeaponKind, weapon: Weapon, strong: boolean): void {
  const from = eyesOf(fighter)
  const ends: Impact[] = []
  // Pellets into one person are one hit, added up: ten little claims would be ten messages.
  const struck = new Map<string, { amount: number; head: boolean }>()
  for (let pellet = 0; pellet < weapon.pellets; pellet += 1) {
    const dir = stray(match, fighter, weapon.spread)
    const wall = castIsland(match.island, from, dir, weapon.range)
    let far = wall
    let who: Fighter | null = null
    let head = false
    for (const other of match.fighters.values()) {
      if (other === fighter || !other.alive) continue
      const hit = strike(other.body, from, dir, far)
      if (!hit) continue
      far = hit.far
      who = other
      head = hit.head
    }
    ends.push({
      x: from.x + dir.x * far,
      y: from.y + dir.y * far,
      z: from.z + dir.z * far,
      on: who ? 'body' : wall < weapon.range ? 'land' : 'sky',
    })
    if (!who) continue
    const sum = struck.get(who.id) ?? { amount: 0, head: false }
    sum.amount += weapon.damage * (head ? weapon.head : 1)
    sum.head ||= head
    struck.set(who.id, sum)
  }
  match.cues.push({ here: true, type: 'shot', by: fighter.id, weapon: kind, from, ends, strong })
  if (struck.size > 0) fighter.tally.hits += 1
  for (const [id, { amount, head }] of struck) {
    if (head) fighter.tally.heads += 1
    hurt(match, id, fighter.id, amount * (strong ? OVERDRIVE_DAMAGE : 1), head, kind)
  }
}

function throwLob(match: Match, fighter: Fighter, weapon: Weapon, strong: boolean): void {
  const from = eyesOf(fighter)
  const dir = stray(match, fighter, weapon.spread)
  const { speed } = weapon.lob!
  const going = { x: dir.x * speed, y: dir.y * speed + 2.5, z: dir.z * speed }
  launch(match, fighter.id, from, going, strong, true)
  match.cues.push({ here: true, type: 'lob', by: fighter.id, from, speed: going, strong })
}

export function launch(match: Match, by: string, from: Vec, speed: Vec, strong: boolean, here: boolean): void {
  match.lobs.push({ by, at: { ...from }, speed: { ...speed }, strong, age: 0, here })
}

/** Flies everything that is in the air, and sets off whatever has met something. */
export function countLobs(match: Match, dt: number): void {
  if (match.lobs.length === 0) return
  const { gravity } = ARSENAL.lobber.lob!
  const flying: Lob[] = []
  for (const lob of match.lobs) {
    lob.age += dt
    lob.speed.y -= gravity * dt
    const fast = Math.hypot(lob.speed.x, lob.speed.y, lob.speed.z)
    const dir = { x: lob.speed.x / fast, y: lob.speed.y / fast, z: lob.speed.z / fast }
    let far = castIsland(match.island, lob.at, dir, fast * dt)
    let met = far < fast * dt
    for (const other of match.fighters.values()) {
      if (!other.alive || other.id === lob.by) continue
      const hit = strike(other.body, lob.at, dir, far)
      if (!hit) continue
      far = hit.far
      met = true
    }
    lob.at.x += dir.x * far
    lob.at.y += dir.y * far
    lob.at.z += dir.z * far
    if (met || lob.age > FUSE) blast(match, lob)
    else flying.push(lob)
  }
  match.lobs = flying
}

function blast(match: Match, lob: Lob): void {
  match.cues.push({ here: false, type: 'blast', by: lob.by, at: { ...lob.at }, strong: lob.strong })
  if (!lob.here) return
  const { damage, lob: thrown } = ARSENAL.lobber
  const thrower = match.fighters.get(lob.by)
  let anybody = false
  for (const other of [...match.fighters.values()]) {
    if (!other.alive) continue
    const dx = other.body.x - lob.at.x
    const dy = other.body.y + 0.9 - lob.at.y
    const dz = other.body.z - lob.at.z
    const near = 1 - Math.hypot(dx, dy, dz) / thrown!.blast
    if (near <= 0) continue
    const own = other.id === lob.by
    if (!own) anybody = true
    // Your own blast mostly throws you, which is a thing people do on purpose.
    const amount = damage * Math.min(1, near * 1.5) * (own ? 0.35 : lob.strong ? OVERDRIVE_DAMAGE : 1)
    if (ownedHere(other)) {
      const push = 13 * near
      const flat = Math.hypot(dx, dz) || 1
      other.body.vx += (dx / flat) * push
      other.body.vz += (dz / flat) * push
      other.body.vy = Math.max(other.body.vy, 0) + push * 0.75
      other.body.grounded = false
    }
    hurt(match, other.id, lob.by, amount, false, 'lobber')
  }
  if (anybody && thrower) thrower.tally.hits += 1
}

/** Damage, from this client's point of view: applied if the body is ours, claimed if it is not. */
export function hurt(match: Match, to: string, by: string, amount: number, head: boolean, weapon: WeaponKind): void {
  const victim = match.fighters.get(to)
  if (!victim || !victim.alive || match.phase === 'over' || match.now < victim.safeUntil) return
  const shooter = match.fighters.get(by)
  match.cues.push({ here: false, type: 'hurt', to, by, amount, head, shielded: victim.shield > 0 })
  if (shooter && by !== to) shooter.tally.dealt += amount
  if (ownedHere(victim)) suffer(match, victim, by, amount, head, weapon)
  else match.cues.push({ here: true, type: 'claim', to, by, amount, head, weapon })
}

/** Damage to a body this client owns. The shield goes first. */
export function suffer(
  match: Match,
  victim: Fighter,
  by: string,
  amount: number,
  head: boolean,
  weapon: WeaponKind,
): void {
  if (!victim.alive || match.phase === 'over' || match.now < victim.safeUntil) return
  const caught = Math.min(victim.shield, amount)
  victim.shield -= caught
  victim.health -= amount - caught
  victim.tally.taken += amount
  victim.hurtAt = match.now
  victim.hurtBy = by
  if (victim.health > 0.5) return
  noteDeath(match, victim.id, by, weapon, head, victim.deaths + 1, true)
}

/**
 * Somebody died, for the `nth` time. Safe to be told twice.
 *
 * The count is what makes it so. The news travels two ways - at once as a
 * message, and again inside the next position update in case the message was
 * lost - and whichever arrives second is about a death already written down.
 */
export function noteDeath(
  match: Match,
  who: string,
  by: string,
  weapon: WeaponKind,
  head: boolean,
  nth: number,
  here: boolean,
): void {
  const victim = match.fighters.get(who)
  if (!victim || nth <= victim.deaths) return
  victim.deaths = nth
  victim.pity += 1
  countDeath(victim.tally, victim.pity)
  fall(match, victim)
  const killer = match.fighters.get(by)
  if (killer && killer !== victim) {
    killer.score += 1
    killer.pity = 0
    const far = Math.hypot(killer.body.x - victim.body.x, killer.body.z - victim.body.z)
    countKill(killer.tally, weapon, far)
  }
  match.cues.push({ here, type: 'died', who, by, weapon, head, nth })
}
