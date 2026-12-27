import { between } from '../random'
import type { Grower } from '../grower'

/** A fallen tree: long, narrow, and usually leaning up to somewhere better. */
export function trunk(g: Grower): void {
  const gap = g.gap()
  const x = g.aside(2)
  g.arc(gap, x, 0, 3)
  g.s += gap
  const rise = g.y < 6 && g.chance(0.6) ? between(g.random, 1, 2.6) : 0
  const log = g.slab('log', { long: g.far(between(g.random, 1.6, 2.2)), half: g.grade(1.05, 0.8), x, rise })
  g.row(log, 6)
  if (g.hard > 0.25 && g.chance(0.6)) g.block('root', log, log.s0 + (log.s1 - log.s0) * 0.42)
}
