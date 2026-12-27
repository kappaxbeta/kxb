import { heightAt, RIM, slopeAt, TOO_STEEP, topOf, type Island, type Point } from '../world'
import { boosted, HASTE_SPEED, WINGS_GRAVITY, WINGS_JUMPS, type Boosted } from './boosters'

/**
 * Feet.
 *
 * An arcade body: quick to start, quick to stop, a floaty jump you can steer.
 * It is a point standing on the height grid with a width that only cover can
 * feel. Slopes up to about fifty degrees are floor; steeper ones are wall on
 * the way up and a slide on the way down, which is what makes a mesa a mesa.
 *
 * People and bots both move through here - a bot that could cross ground you
 * cannot would be cheating in the one way you would notice.
 */

export const EYES = 1.62
export const TALL = 1.85
export const WIDE = 0.45

const SPEED = 7.6
const GROUND_GRIP = 13
const AIR_GRIP = 3.2
const GRAVITY = 21
const JUMP = 8
const PAD_LAUNCH = 17
/** How far down the ground may drop away in one step and still be walked rather than fallen off. */
const STICK = 0.35
const PAD_REACH = 1.3

export type Body = {
  x: number
  /** The soles, not the middle. */
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  grounded: boolean
  /** Jumps left before touching down again. */
  jumps: number
}

/** What somebody wants to do this step, whoever or whatever is deciding. */
export type Drive = {
  /** Forward and sideways, each -1 to 1, relative to `yaw`. */
  ahead: number
  aside: number
  yaw: number
  pitch: number
  jump: boolean
  fire: boolean
}

export const still = (): Drive => ({ ahead: 0, aside: 0, yaw: 0, pitch: 0, jump: false, fire: false })

export type Footfall = 'jump' | 'land' | 'pad' | null

export const bodyAt = (x: number, y: number, z: number): Body => ({
  x,
  y,
  z,
  vx: 0,
  vy: 0,
  vz: 0,
  grounded: true,
  jumps: 1,
})

const lean: Point = { x: 0, z: 0 }

/** The floor under a point, counting the top of any cover you are high enough to be standing on. */
export function floorAt(island: Island, x: number, z: number, feet: number): number {
  let floor = heightAt(island.ground, x, z)
  for (const cover of island.covers) {
    const top = topOf(cover)
    if (top > floor && feet >= top - 0.3 && (cover.x - x) ** 2 + (cover.z - z) ** 2 < cover.r * cover.r) floor = top
  }
  return floor
}

export function move(island: Island, body: Body, drive: Drive, who: Boosted, now: number, dt: number): Footfall {
  const speed = SPEED * (boosted(who, 'haste', now) ? HASTE_SPEED : 1)
  const wings = boosted(who, 'wings', now)
  let step: Footfall = null

  // --- what the legs ask for ---
  const size = Math.max(1, Math.hypot(drive.ahead, drive.aside))
  const sin = Math.sin(drive.yaw)
  const cos = Math.cos(drive.yaw)
  const wantX = ((-sin * drive.ahead + cos * drive.aside) / size) * speed
  const wantZ = ((-cos * drive.ahead - sin * drive.aside) / size) * speed
  const grip = Math.min(1, (body.grounded ? GROUND_GRIP : AIR_GRIP) * dt)
  body.vx += (wantX - body.vx) * grip
  body.vz += (wantZ - body.vz) * grip

  if (drive.jump && (body.grounded || body.jumps > 0)) {
    if (!body.grounded) body.jumps -= 1
    body.vy = JUMP
    body.grounded = false
    step = 'jump'
  }

  if (body.grounded && island.pads.some((pad) => (pad.x - body.x) ** 2 + (pad.z - body.z) ** 2 < PAD_REACH ** 2)) {
    body.vy = PAD_LAUNCH
    body.grounded = false
    step = 'pad'
  }

  // --- a slope too steep to stand on pushes you off it ---
  if (body.grounded) {
    slopeAt(island.ground, body.x, body.z, lean)
    const steep = Math.hypot(lean.x, lean.z)
    if (steep > TOO_STEEP && body.y < heightAt(island.ground, body.x, body.z) + 0.05) {
      body.vx -= (lean.x / steep) * GRAVITY * dt
      body.vz -= (lean.z / steep) * GRAVITY * dt
    }
  }

  // --- along ---
  const wasFloor = floorAt(island, body.x, body.z, body.y)
  let x = body.x + body.vx * dt
  let z = body.z + body.vz * dt
  const ahead = floorAt(island, x, z, body.y)
  const run = Math.hypot(x - body.x, z - body.z)
  if (run > 1e-5 && ahead > body.y + 0.02 && ahead - wasFloor > run * TOO_STEEP) {
    // A wall of rock: keep only the part of the step that runs along it.
    slopeAt(island.ground, x, z, lean)
    const steep = Math.hypot(lean.x, lean.z) || 1
    const into = (body.vx * lean.x + body.vz * lean.z) / steep
    if (into > 0) {
      body.vx -= (into * lean.x) / steep
      body.vz -= (into * lean.z) / steep
    }
    x = body.x + body.vx * dt
    z = body.z + body.vz * dt
    if (floorAt(island, x, z, body.y) - wasFloor > run * TOO_STEEP * 1.5) {
      x = body.x
      z = body.z
    }
  }
  body.x = x
  body.z = z

  for (const cover of island.covers) {
    const dx = body.x - cover.x
    const dz = body.z - cover.z
    const reach = cover.r + WIDE
    const d2 = dx * dx + dz * dz
    if (d2 >= reach * reach || body.y >= topOf(cover) - 0.3 || body.y + TALL <= cover.y) continue
    const d = Math.sqrt(d2) || 1e-3
    body.x = cover.x + (dx / d) * reach
    body.z = cover.z + (dz / d) * reach
    const into = (body.vx * dx + body.vz * dz) / d
    if (into < 0) {
      body.vx -= (into * dx) / d
      body.vz -= (into * dz) / d
    }
  }

  const away = Math.hypot(body.x, body.z)
  if (away > RIM) {
    // The field gives a little shove back, so running along it is a slide and not a stop.
    const nx = body.x / away
    const nz = body.z / away
    body.x = nx * RIM
    body.z = nz * RIM
    const into = body.vx * nx + body.vz * nz
    if (into > 0) {
      body.vx -= into * 1.4 * nx
      body.vz -= into * 1.4 * nz
    }
  }

  // --- up and down ---
  const floor = floorAt(island, body.x, body.z, body.y)
  if (body.grounded && body.y - floor <= STICK) {
    body.y = floor
    body.vy = 0
    return step
  }
  const fell = body.grounded
  body.grounded = false
  if (fell) body.vy = 0
  body.vy -= GRAVITY * (wings && body.vy < 3 ? WINGS_GRAVITY : 1) * dt
  body.y += body.vy * dt
  if (body.y <= floor) {
    const hard = body.vy < -7
    body.y = floor
    body.vy = 0
    body.grounded = true
    body.jumps = wings ? WINGS_JUMPS : 1
    return step ?? (hard ? 'land' : null)
  }
  return step
}
