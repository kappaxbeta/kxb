import { bearing, distance, turnTo } from './field'
import type { Game } from './game'
import { RADIUS } from './rocks'
import { IDLE, type Controls } from './ship'
import { SHOT_SPEED } from './shots'

/**
 * The attract-mode pilot: plays behind the cover until somebody presses PLAY.
 *
 * Not good, on purpose - a cabinet's demo that never dies is a demo nobody
 * believes. It turns to whatever is nearest, leads it a little, fires when it
 * is roughly lined up, and burns now and then because sitting still looks
 * like a screenshot. It never dodges, which is how it shows off the pity.
 */
export function pilot(g: Game, clock: number): Controls {
  const s = g.ship
  const targets = [
    ...g.rocks.map(r => ({ x: r.x, y: r.y, vx: r.vx, vy: r.vy, r: RADIUS[r.size] })),
    ...(g.saucer ? [{ x: g.saucer.x, y: g.saucer.y, vx: 0, vy: 0, r: 10 }] : []),
  ]
  if (!targets.length) return { ...IDLE, turn: 0.4, thrust: 0.3 }

  const far = (t: { x: number; y: number; r: number }) => distance(g.field, s, t) - t.r
  const target = targets.reduce((best, t) => (far(t) < far(best) ? t : best))
  const flight = distance(g.field, s, target) / SHOT_SPEED
  const heading = bearing(g.field, s, { x: target.x + target.vx * flight, y: target.y + target.vy * flight })
  const off = turnTo(s.angle, heading)
  return {
    // Keys rather than a heading: the nose swings past and comes back, like a hand's would.
    turn: Math.max(-1, Math.min(1, off * 3)),
    heading: null,
    thrust: far(target) > 60 && Math.abs(off) < 0.6 && Math.sin(clock * 1.3) > 0.1 ? 0.8 : 0,
    fire: Math.abs(off) < 0.2,
    warp: false,
  }
}
