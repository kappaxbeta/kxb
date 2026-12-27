import { at, FLOOR, inside, type Plan } from './plan'

/**
 * Who can see what. Only arithmetic that is exact, because whether a night can
 * be finished is decided with it, and four browsers have to agree on that.
 */

/** Cosine, squared, of half a guard's cone: a little over thirty degrees each side. */
const NARROW = 0.72

export const blocks = (plan: Plan, x: number, y: number, shut: (door: number) => boolean): boolean => {
  if (!inside(x, y)) return true
  const tile = at(x, y)
  return plan.tiles[tile] !== FLOOR || (plan.doorAt[tile] >= 0 && shut(plan.doorAt[tile]))
}

export function clear(plan: Plan, x: number, y: number, tx: number, ty: number, shut: (door: number) => boolean): boolean {
  const dx = tx - x
  const dy = ty - y
  const steps = Math.ceil(Math.sqrt(dx * dx + dy * dy) * 4)
  for (let step = 1; step < steps; step += 1) {
    if (blocks(plan, Math.round(x + (dx * step) / steps), Math.round(y + (dy * step) / steps), shut)) return false
  }
  return true
}

export type Looker = { x: number; y: number; fx: number; fy: number }

/** Whether somebody looking along (fx, fy) sees a spot, `reach` tiles far. Right beside them counts from any side. */
export function sees(plan: Plan, who: Looker, reach: number, tx: number, ty: number, shut: (door: number) => boolean): boolean {
  const dx = tx - who.x
  const dy = ty - who.y
  const far = dx * dx + dy * dy
  if (far > reach * reach) return false
  if (far > 0.8) {
    const ahead = dx * who.fx + dy * who.fy
    if (ahead <= 0 || ahead * ahead < NARROW * far) return false
  }
  return clear(plan, who.x, who.y, tx, ty, shut)
}
