import { clearBetween, findWay, heightAt, type Point, type Vec } from '../world'
import { ARSENAL, eyesOf, isBooster, MAX_HEALTH, SOFT, type Fighter, type Match, type WeaponKind } from '../rules'
import { wants } from '../rules/boosters'
import type { Skill } from './skill'

/**
 * A bot's head.
 *
 * Three habits, run in order every step: look (who can I see, and have I had
 * time to notice them), decide (where am I going, and is it worth it), and do
 * (turn, walk, pull). The output is a `Drive` - the same stick and trigger a
 * person has - so everything a bot does goes through the same feet and the
 * same guns as you.
 *
 * It aims at where you are plus an error that wanders, rather than rolling a
 * die for each shot: a bot that misses should look like it is trying.
 */

export type Brain = {
  target: string | null
  /** The clock when the target becomes something to shoot at rather than something glimpsed. */
  noticed: number
  /** Where the target was last seen, and when. A bot goes and looks. */
  lastSeen: Point | null
  lookAt: number
  goal: Point | null
  decideAt: number
  way: Point[]
  along: number
  side: number
  sideUntil: number
  offYaw: number
  offPitch: number
  driftAt: number
  burstUntil: number
  restUntil: number
  stuckFrom: Point
  stuckAt: number
}

export const newBrain = (): Brain => ({
  target: null,
  noticed: 0,
  lastSeen: null,
  lookAt: 0,
  goal: null,
  decideAt: 0,
  way: [],
  along: 0,
  side: 1,
  sideUntil: 0,
  offYaw: 0,
  offPitch: 0,
  driftAt: 0,
  burstUntil: 0,
  restUntil: 0,
  stuckFrom: { x: 0, z: 0 },
  stuckAt: 0,
})

/** How far away each gun would like you to be. */
const LIKES: Record<WeaponKind, number> = { blaster: 13, scatter: 5.5, rail: 28, lobber: 17 }

const flat = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.z - b.z)
const wrap = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle))

export function think(match: Match, me: Fighter, brain: Brain, skill: Skill, dt: number): void {
  if (!me.alive) {
    brain.target = null
    brain.goal = null
    brain.way = []
    return
  }
  if (match.now >= brain.lookAt) {
    brain.lookAt = match.now + 0.14
    look(match, me, brain, skill)
  }
  if (match.now >= brain.decideAt) decide(match, me, brain)
  const target = brain.target ? (match.fighters.get(brain.target) ?? null) : null
  const seen = target?.alive ? target : null
  chooseGun(me, seen)
  walk(match, me, brain, seen)
  aim(match, me, brain, skill, seen, dt)
}

// --- look -------------------------------------------------------------------

function look(match: Match, me: Fighter, brain: Brain, skill: Skill): void {
  const eyes = eyesOf(me)
  let best: Fighter | null = null
  let least = Infinity
  for (const other of match.fighters.values()) {
    if (other === me || !other.alive) continue
    const far = flat(me.body, other.body)
    if (far > skill.sees) continue
    const grudge = me.hurtBy === other.id && match.now - me.hurtAt < 3
    const turned = Math.abs(wrap(bearing(me.body, other.body) - me.yaw))
    // Nobody has eyes in the back of their head, unless you are close enough to hear or have just shot them.
    if (turned > 1.15 && far > 9 && !grudge && brain.target !== other.id) continue
    const score = far * (grudge ? 0.5 : 1) * (brain.target === other.id ? 0.7 : 1)
    if (score >= least) continue
    if (!clearBetween(match.island, eyes, { x: other.body.x, y: other.body.y + 1.2, z: other.body.z })) continue
    best = other
    least = score
  }
  if (!best) {
    brain.target = null
    return
  }
  if (best.id !== brain.target) brain.noticed = match.now + skill.notice * (0.7 + match.random() * 0.6)
  brain.target = best.id
  brain.lastSeen = { x: best.body.x, z: best.body.z }
}

/** The yaw that looks from one place at another. Yaw 0 is down -z. */
const bearing = (from: Point, to: Point): number => Math.atan2(from.x - to.x, from.z - to.z)

// --- decide -----------------------------------------------------------------

function decide(match: Match, me: Fighter, brain: Brain): void {
  brain.decideAt = match.now + 0.9 + match.random() * 0.8
  const goal = wish(match, me, brain)
  if (!goal) return
  brain.goal = goal
  brain.way = findWay(match.island.nav, me.body, goal)
  brain.along = 1
}

/** The most useful place to be: something to pick up, somebody to go and find, or just somewhere else. */
function wish(match: Match, me: Fighter, brain: Brain): Point | null {
  const weak = me.health + me.shield < 55
  let best: Point | null = null
  let most = 0
  for (const stand of match.island.stands) {
    if (match.gone[stand.id] > match.now) continue
    let worth = 0
    if (isBooster(stand.kind)) {
      if (!wants(me, stand.kind)) continue
      if (stand.kind === 'heart') worth = weak ? 60 : (MAX_HEALTH - me.health) * 0.3
      else worth = stand.kind === 'overdrive' ? 30 : stand.kind === 'shield' ? 26 : 14
    } else worth = me.special ? 3 : 24
    const score = worth / (7 + flat(me.body, stand))
    if (score > most) {
      best = stand
      most = score
    }
  }
  if (brain.target && !weak && most < 1.4) return null
  if (!brain.target && brain.lastSeen && !weak && most < 1) {
    const place = brain.lastSeen
    brain.lastSeen = null
    return place
  }
  if (best && most > 0.35) return best
  if (brain.goal && flat(me.body, brain.goal) > 4) return brain.goal
  const { spawns } = match.island
  return spawns[Math.floor(match.random() * spawns.length)]
}

function chooseGun(me: Fighter, target: Fighter | null): void {
  if (!me.special) return
  const far = target ? flat(me.body, target.body) : 20
  const useful = me.special === 'scatter' ? far < 14 : me.special === 'lobber' ? far > 6 && far < 32 : far > 7
  me.holding = useful ? me.special : 'blaster'
}

// --- do ---------------------------------------------------------------------

function walk(match: Match, me: Fighter, brain: Brain, target: Fighter | null): void {
  const { body, drive } = me
  let toX = 0
  let toZ = 0

  while (brain.along < brain.way.length && flat(body, brain.way[brain.along]) < 1.1) brain.along += 1
  const next = brain.way[brain.along]
  const errand = next && (!target || me.health + me.shield < 55)
  if (next && (errand || !target)) {
    toX = next.x - body.x
    toZ = next.z - body.z
  } else if (target) {
    // Circle at the distance this gun likes, changing direction before it can be learnt.
    if (match.now > brain.sideUntil) {
      brain.side = match.random() < 0.5 ? -1 : 1
      brain.sideUntil = match.now + 0.5 + match.random() * 1.3
    }
    const dx = target.body.x - body.x
    const dz = target.body.z - body.z
    const far = Math.hypot(dx, dz) || 1
    const close = Math.max(-1, Math.min(1, (far - LIKES[me.holding]) / 5))
    toX = (dx / far) * close + (-dz / far) * brain.side * 0.9
    toZ = (dz / far) * close + (dx / far) * brain.side * 0.9
  }
  const long = Math.hypot(toX, toZ)
  const sin = Math.sin(me.yaw)
  const cos = Math.cos(me.yaw)
  drive.ahead = long < 0.05 ? 0 : (-sin * toX - cos * toZ) / long
  drive.aside = long < 0.05 ? 0 : (cos * toX - sin * toZ) / long

  if (match.now >= brain.stuckAt) {
    // Going nowhere while trying to: hop, and think again about the way.
    if (long > 0.05 && flat(body, brain.stuckFrom) < 0.6 && body.grounded) {
      drive.jump = true
      brain.side *= -1
      brain.decideAt = Math.min(brain.decideAt, match.now + 0.25)
    } else if (target && body.grounded && match.random() < 0.16) drive.jump = true
    brain.stuckFrom = { x: body.x, z: body.z }
    brain.stuckAt = match.now + 0.55
  }
  // A step up on the way that is a jump and not a stride.
  if (next && body.grounded && long < 2.6 && heightAt(match.island.ground, next.x, next.z) - body.y > 0.9) drive.jump = true
}

function aim(match: Match, me: Fighter, brain: Brain, skill: Skill, target: Fighter | null, dt: number): void {
  const { drive, body } = me
  let yaw = me.yaw
  let pitch = 0
  let turn = skill.turn
  if (target) {
    if (match.now > brain.driftAt) {
      const kind = target.pity >= SOFT ? 2 : 1
      const rushed = 1 + Math.hypot(target.body.vx, target.body.vz) * 0.06
      const wide = skill.wander * kind * rushed
      brain.offYaw = (match.random() + match.random() - 1) * wide
      brain.offPitch = (match.random() + match.random() - 1) * wide * 0.8
      brain.driftAt = match.now + 0.22 + match.random() * 0.3
    }
    const at = aimPoint(me, target)
    const eyes = eyesOf(me)
    const far = Math.hypot(at.x - eyes.x, at.z - eyes.z)
    yaw = bearing(body, at) + brain.offYaw
    pitch = Math.atan2(at.y - eyes.y, far) + brain.offPitch
    const lob = ARSENAL[me.holding].lob
    if (lob) pitch += (lob.gravity * far) / (2 * lob.speed * lob.speed) - 0.09
  } else {
    const next = brain.way[brain.along]
    if (next) yaw = bearing(body, next)
    turn *= 0.6
  }
  const off = wrap(yaw - me.yaw)
  const most = turn * dt
  drive.yaw = me.yaw + Math.max(-most, Math.min(most, off * Math.min(1, skill.grip * dt)))
  drive.pitch = Math.max(-1.2, Math.min(1.2, me.pitch + (pitch - me.pitch) * Math.min(1, skill.grip * 0.7 * dt)))
  drive.fire = target !== null && match.now > brain.noticed && Math.abs(off) < 0.16 && pulling(match, brain, skill)
  // A gun that wants the trigger let go gets it let go.
  if (!ARSENAL[me.holding].auto && !me.released) drive.fire = false
}

/** Bursts, with a breath between them that is shorter the meaner they are. */
function pulling(match: Match, brain: Brain, skill: Skill): boolean {
  if (match.now < brain.restUntil) return false
  if (match.now > brain.burstUntil) {
    if (brain.burstUntil > brain.restUntil) {
      brain.restUntil = match.now + (1 - skill.trigger) * (0.6 + match.random() * 0.8)
      return false
    }
    brain.burstUntil = match.now + 0.35 + match.random() * 0.7
  }
  return true
}

function aimPoint(me: Fighter, target: Fighter): Vec {
  const { body } = target
  const lob = ARSENAL[me.holding].lob
  // Only the slow gun has to lead; everything else arrives at once.
  const lead = lob ? flat(me.body, body) / lob.speed : 0
  return { x: body.x + body.vx * lead, y: body.y + (lob ? 0.2 : 1.15), z: body.z + body.vz * lead }
}
