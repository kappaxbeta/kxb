import { bearing, distance, turnTo, wrap, type Field } from './field'
import { rockPace, swerve } from './pity'
import type { Random } from './random'

/**
 * The rocks: how they are cut, how they drift, how they come apart.
 *
 * Three sizes, each breaking into two of the next, faster ones; the smallest
 * is just gone. A rock is a circle to anything that hits it and a crooked
 * polygon to anybody looking (`shape`, one reach per corner), cut from the
 * game's own dice so the same seed breaks the same way.
 */

export type Size = 1 | 2 | 3

export interface Rock {
  /** Stays with the rock for life: the draw code hangs its outline and its blink on it. */
  id: number
  x: number
  y: number
  vx: number
  vy: number
  size: Size
  angle: number
  spin: number
  /** Reach of each corner, as a share of the radius. */
  shape: number[]
  /** Seconds it has existed, for the fade in. */
  age: number
}

export const RADIUS: Record<Size, number> = { 3: 21, 2: 12, 1: 6.5 }
export const POINTS: Record<Size, number> = { 3: 20, 2: 50, 1: 100 }
const SPEED: Record<Size, number> = { 3: 25, 2: 42, 1: 64 }
/** How many small rocks' worth of work a rock is: what the heartbeat counts. */
export const WEIGHT: Record<Size, number> = { 3: 7, 2: 3, 1: 1 }

/** A little inside the outline, so a graze that looks like a miss is one. */
export const hitRadius = (size: Size) => RADIUS[size] * 0.88

export const rocksIn = (wave: number) => Math.min(3 + wave, 11)
/** Each wave drifts a little faster, up to twice as fast. */
const hurry = (wave: number) => 1 + Math.min(wave - 1, 14) * 0.07

/** How far off a rock starts steering round you, once it feels sorry enough to. */
const SWERVE_RANGE = 78
/** A new wave never starts closer than this. */
export const CLEAR_START = 88

export function cutRock(
  rng: Random,
  id: number,
  size: Size,
  at: { x: number; y: number },
  heading: number,
  wave: number,
): Rock {
  const corners = 9 + Math.floor(rng() * 4)
  const speed = SPEED[size] * hurry(wave) * (0.75 + rng() * 0.5)
  return {
    id,
    x: at.x,
    y: at.y,
    vx: Math.cos(heading) * speed,
    vy: Math.sin(heading) * speed,
    size,
    angle: rng() * Math.PI * 2,
    spin: (rng() - 0.5) * (size === 3 ? 0.9 : 2.2),
    shape: Array.from({ length: corners }, () => 0.78 + rng() * 0.32),
    age: 0,
  }
}

/** A wave's rocks, none of them on top of the ship. */
export function newWave(
  rng: Random,
  field: Field,
  wave: number,
  ship: { x: number; y: number },
  nextId: () => number,
): Rock[] {
  return Array.from({ length: rocksIn(wave) }, () => {
    let at = { x: rng() * field.w, y: rng() * field.h }
    for (let i = 0; i < 40 && distance(field, at, ship) < CLEAR_START; i++) {
      at = { x: rng() * field.w, y: rng() * field.h }
    }
    return cutRock(rng, nextId(), 3, at, rng() * Math.PI * 2, wave)
  })
}

/** The two halves of a broken rock, thrown either side of where it was going. */
export function breakRock(rng: Random, rock: Rock, wave: number, nextId: () => number): Rock[] {
  if (rock.size === 1) return []
  const size = (rock.size - 1) as Size
  const heading = Math.atan2(rock.vy, rock.vx)
  return [-1, 1].map(side => {
    const off = heading + side * (0.35 + rng() * 0.75)
    const step = RADIUS[size] * 0.7
    const at = { x: rock.x + Math.cos(off) * step, y: rock.y + Math.sin(off) * step }
    return cutRock(rng, nextId(), size, at, off, wave)
  })
}

export function driftRocks(
  rocks: Rock[],
  field: Field,
  ship: { x: number; y: number } | null,
  pity: number,
  wave: number,
  dt: number,
) {
  const pace = rockPace(pity)
  const turn = swerve(pity, wave)
  for (const r of rocks) {
    if (ship && turn > 0) {
      const near = 1 - (distance(field, ship, r) - RADIUS[r.size]) / SWERVE_RANGE
      if (near > 0) {
        // Turn, never brake: the rock goes round at the speed it came, which reads as manners.
        const heading = Math.atan2(r.vy, r.vx)
        const away = turnTo(heading, bearing(field, ship, r))
        const by = Math.sign(away) * Math.min(Math.abs(away), turn * Math.min(near, 1) * dt)
        const speed = Math.hypot(r.vx, r.vy)
        r.vx = Math.cos(heading + by) * speed
        r.vy = Math.sin(heading + by) * speed
      }
    }
    r.x = wrap(r.x + r.vx * pace * dt, field.w)
    r.y = wrap(r.y + r.vy * pace * dt, field.h)
    r.angle += r.spin * dt
    r.age += dt
  }
}
