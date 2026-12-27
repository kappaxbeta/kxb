import { bearing, wrap, type Field } from './field'
import type { Random } from './random'
import { SAUCER_SHOT_LIFE, SAUCER_SHOT_SPEED, type Shot } from './shots'

/**
 * The saucer that wanders through now and then.
 *
 * The big one shoots anywhere; the small one, once you are good enough to
 * meet it, shoots at you and is worth the trouble. It crosses once, side to
 * side, changing its mind about how high as it goes, and leaves by the far
 * edge - the one thing here that does not come back round.
 */
export interface Saucer {
  x: number
  y: number
  dir: 1 | -1
  vy: number
  small: boolean
  /** Seconds until it changes height, and until it fires. */
  drift: number
  wait: number
}

export const saucerRadius = (small: boolean) => (small ? 6 : 10)
export const saucerPoints = (small: boolean) => (small ? 500 : 200)

const SPEED = 46
/** Below this score every saucer is the big, harmless one. */
const SMALL_FROM = 3000

export function newSaucer(rng: Random, field: Field, score: number): Saucer {
  const dir = rng() < 0.5 ? 1 : -1
  const small = score >= SMALL_FROM && rng() < 0.55
  const r = saucerRadius(small)
  return { x: dir === 1 ? -r : field.w + r, y: field.h * (0.15 + rng() * 0.7), dir, vy: 0, small, drift: 0.8, wait: 1.2 }
}

/** Moves it. False once it has left. */
export function flySaucer(s: Saucer, rng: Random, field: Field, dt: number): boolean {
  s.drift -= dt
  if (s.drift <= 0) {
    s.drift = 0.7 + rng() * 0.9
    s.vy = (Math.floor(rng() * 3) - 1) * SPEED * 0.7
  }
  s.x += s.dir * SPEED * (s.small ? 1.25 : 1) * dt
  s.y = wrap(s.y + s.vy * dt, field.h)
  const r = saucerRadius(s.small)
  return s.x >= -r - 1 && s.x <= field.w + r + 1
}

export function saucerShot(s: Saucer, rng: Random, field: Field, ship: { x: number; y: number }): Shot {
  const heading = s.small ? bearing(field, s, ship) + (rng() - 0.5) * 0.5 : rng() * Math.PI * 2
  return {
    x: wrap(s.x, field.w),
    y: s.y,
    vx: Math.cos(heading) * SAUCER_SHOT_SPEED,
    vy: Math.sin(heading) * SAUCER_SHOT_SPEED,
    life: SAUCER_SHOT_LIFE,
    theirs: true,
  }
}
