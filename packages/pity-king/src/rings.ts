import type { Random } from './random'
import {
  downhill,
  girderBelow,
  HALF,
  kingGirder,
  KING_X,
  RING_RADIUS,
  spans,
  surfaceY,
  type Ladder,
  type Tower,
} from './tower'

/**
 * What the king throws: rings of light that roll downhill.
 *
 * A ring rolls along its girder toward the low end, drops through the gap to
 * the girder below - which slopes the other way, so it comes back - and at
 * every ladder top it passes it may take the ladder down instead, which is
 * what makes a ring dangerous: you cannot only watch the girder you are on.
 * On the floor it rolls into the portal at the left wall and is gone.
 *
 * Whether it takes a ladder is drawn from the session's own seeded random,
 * once per ladder per ring, so a ring that rolls past a ladder has decided.
 */

export const RING_FALL = 16
export const RING_LADDER = 2.2

export type RingState = 'roll' | 'fall' | 'ladder'

export type Ring = {
  id: number
  x: number
  /** Centre. */
  y: number
  vx: number
  vy: number
  state: RingState
  girder: number
  ladder: Ladder | null
  /** Ladders already decided about, by their x, on the current girder. */
  passed: number[]
  /** Angle of roll, for the picture. */
  spin: number
  /** Already scored a jump over. */
  cleared: boolean
}

export function throwRing(id: number, tower: Tower): Ring {
  const top = kingGirder(tower)
  const x = KING_X + 1.1
  return {
    id,
    x,
    y: surfaceY(top, x) + RING_RADIUS,
    vx: 0,
    vy: 0,
    state: 'roll',
    girder: top.index,
    ladder: null,
    passed: [],
    spin: 0,
    cleared: false,
  }
}

/** Advance one ring. False once it has gone into the portal. */
export function stepRing(ring: Ring, tower: Tower, speed: number, ladderChance: number, random: Random, dt: number): boolean {
  if (ring.state === 'roll') {
    const girder = tower.girders[ring.girder]
    const direction = downhill(girder)
    const before = ring.x
    ring.x += direction * speed * dt
    ring.spin -= (direction * speed * dt) / RING_RADIUS

    if (girder.index === 0 && ring.x < -HALF + 0.45) return false

    for (const ladder of tower.ladders) {
      if (ladder.to !== girder.index || ring.passed.includes(ladder.x)) continue
      const crossed = (before - ladder.x) * (ring.x - ladder.x) <= 0
      if (!crossed) continue
      ring.passed.push(ladder.x)
      if (random() < ladderChance) {
        ring.state = 'ladder'
        ring.ladder = ladder
        ring.x = ladder.x
        return true
      }
    }

    if (!spans(girder, ring.x)) {
      ring.state = 'fall'
      ring.vx = direction * speed * 0.55
      ring.vy = 0
      return true
    }
    ring.y = surfaceY(girder, ring.x) + RING_RADIUS
    return true
  }

  if (ring.state === 'ladder') {
    const ladder = ring.ladder
    if (!ladder) return false
    ring.y -= RING_LADDER * dt
    ring.spin += dt * 4
    if (ring.y - RING_RADIUS <= ladder.bottom) settle(ring, ladder.from, ladder.bottom)
    return true
  }

  // Falling.
  const before = ring.y - RING_RADIUS
  ring.vy -= RING_FALL * dt
  ring.x += ring.vx * dt
  if (Math.abs(ring.x) > HALF - RING_RADIUS) {
    ring.x = Math.sign(ring.x) * (HALF - RING_RADIUS)
    ring.vx = -ring.vx * 0.3
  }
  ring.y += ring.vy * dt
  const landing = girderBelow(tower, ring.x, before + 0.02, true)
  if (landing && ring.y - RING_RADIUS <= surfaceY(landing, ring.x)) {
    settle(ring, landing.index, surfaceY(landing, ring.x))
  } else if (ring.y < -6) {
    return false
  }
  return true
}

function settle(ring: Ring, girder: number, line: number): void {
  ring.state = 'roll'
  ring.girder = girder
  ring.ladder = null
  ring.passed = []
  ring.y = line + RING_RADIUS
  ring.vx = 0
  ring.vy = 0
}
