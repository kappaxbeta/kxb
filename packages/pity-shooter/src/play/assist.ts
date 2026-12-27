import { clearBetween } from '../world'
import { ARSENAL, eyesOf, lookingAt, strike, type Fighter, type Match } from '../rules'
import type { Hands } from './hands'

/**
 * A little help for thumbs. A mouse gets none.
 *
 * One thumb walks and turns, which leaves nothing to look up and down with and
 * makes a poor pointer besides. So facing somebody is enough: the view settles
 * onto them, up or down as well, and the gun goes off by itself once it is
 * really on them. What it will not do is find them for you - they have to be
 * roughly in front, in sight and in range - or hold you there: steer away and
 * it lets go.
 */

/** Radians to either side that count as facing somebody. */
const FACING = 0.36
/** The same with a second thumb on the view, which is somebody aiming for themselves. */
const AIMING = 0.16
/** How fast the view settles, per second, and how fast when you are steering the other way. */
const SETTLE = 6.5
const LET_GO = 1.2

export type Help = {
  found: boolean
  /** Whether the gun is on them now. */
  fire: boolean
  /** What to multiply turning by: less near a target, so a thumb does not sail past it. */
  ease: number
}

const NOBODY: Help = { found: false, fire: false, ease: 1 }

export function help(match: Match, you: Fighter, hands: Hands, dt: number): Help {
  const eyes = eyesOf(you)
  const weapon = ARSENAL[you.holding]
  const range = Math.min(55, weapon.range)
  let best: { yaw: number; pitch: number; cost: number } | null = null
  for (const other of match.fighters.values()) {
    if (other === you || !other.alive) continue
    const dx = other.body.x - eyes.x
    const dy = other.body.y + 1.1 - eyes.y
    const dz = other.body.z - eyes.z
    const flat = Math.hypot(dx, dz)
    if (flat > range) continue
    const turn = Math.atan2(-dx, -dz) - hands.yaw
    const yaw = Math.atan2(Math.sin(turn), Math.cos(turn))
    const pitch = Math.atan2(dy, flat) - hands.pitch
    if (hands.looking ? Math.hypot(yaw, pitch) > AIMING : Math.abs(yaw) > FACING) continue
    // The one you are facing, unless somebody is a good deal nearer.
    const cost = Math.abs(yaw) + flat * 0.012
    if (best && cost > best.cost) continue
    if (!clearBetween(match.island, eyes, { x: other.body.x, y: other.body.y + 1.1, z: other.body.z })) continue
    best = { yaw, pitch, cost }
  }
  if (!best) return NOBODY

  // Turning right is yaw going down, so the two agree when their signs differ.
  const leaving = Math.abs(hands.turning) > 0.45 && Math.sign(hands.turning) === Math.sign(best.yaw)
  const settle = 1 - Math.exp(-dt * (leaving ? LET_GO : SETTLE))
  hands.yaw += best.yaw * settle
  hands.pitch += best.pitch * settle
  const ease = leaving ? 1 : 0.55
  // Thrown things need judging, so those are left to the button.
  if (weapon.lob) return { found: true, fire: false, ease }
  const dir = lookingAt(hands.yaw, hands.pitch)
  for (const other of match.fighters.values()) {
    if (other !== you && other.alive && strike(other.body, eyes, dir, range)) return { found: true, fire: true, ease }
  }
  return { found: true, fire: false, ease }
}

/** Lets the view drift back to straight ahead. */
export function level(hands: Hands, dt: number): void {
  hands.pitch *= Math.exp(-dt * 2.6)
}
