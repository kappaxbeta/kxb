import { wrap, type Field } from './field'

/** A shot, yours or the saucer's: straight on, round the edges, then gone. */
export interface Shot {
  x: number
  y: number
  vx: number
  vy: number
  /** Seconds left. */
  life: number
  /** The saucer's: hits you, and nothing else. */
  theirs: boolean
}

export const SHOT_SPEED = 265
export const SHOT_LIFE = 0.62
export const SAUCER_SHOT_SPEED = 120
export const SAUCER_SHOT_LIFE = 1.5
export const SHOT_R = 1.4

export function moveShots(shots: Shot[], field: Field, dt: number): Shot[] {
  for (const s of shots) {
    s.x = wrap(s.x + s.vx * dt, field.w)
    s.y = wrap(s.y + s.vy * dt, field.h)
    s.life -= dt
  }
  return shots.filter(s => s.life > 0)
}
