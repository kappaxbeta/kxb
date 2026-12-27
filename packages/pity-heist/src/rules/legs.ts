import { blocks, type Night } from '../night'
import type { Heist } from './heist'

/** Walking, with walls. A thief is a circle, and slides along what they bump into. */
const ROUND = 0.32

export type Body = { x: number; y: number; fx: number; fy: number }

export function move(body: Body, night: Night, heist: Heist, wish: { x: number; y: number }, pace: number, dt: number): void {
  const long = Math.sqrt(wish.x * wish.x + wish.y * wish.y)
  if (long < 0.05) return
  const by = (Math.min(1, long) * pace * dt) / long
  body.fx = wish.x / long
  body.fy = wish.y / long
  const shut = (door: number) => !heist.doors[door]?.open
  const free = (x: number, y: number) =>
    ![[-ROUND, -ROUND], [ROUND, -ROUND], [-ROUND, ROUND], [ROUND, ROUND]].some(([dx, dy]) => blocks(night.plan, Math.round(x + dx), Math.round(y + dy), shut))
  // A lock that closed on somebody lets them out rather than holding them.
  const stuck = !free(body.x, body.y)
  const x = body.x + wish.x * by
  const y = body.y + wish.y * by
  if (stuck || free(x, body.y)) body.x = x
  if (stuck || free(body.x, y)) body.y = y
}
