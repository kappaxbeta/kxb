import type { Grower } from '../grower'

/** A gap too wide to jump, with a wall along it. Steer into the wall and run. */
export function wallRun(g: Grower): void {
  const many = g.hard > 0.45 && g.chance(0.5) ? 2 : 1
  let side: -1 | 1 = g.x > 1 ? -1 : g.x < -1 ? 1 : g.chance(0.5) ? 1 : -1
  const run = g.slab('stone', { long: g.far(0.7), half: 2 })
  for (let n = 0; n < many; n += 1) {
    const lead = g.far(n === 0 ? 0.3 : 0.2)
    const long = g.far(g.grade(1, 1.25))
    const face = g.x + side * (n === 0 ? 2.1 : 2.6)
    g.wall({ s0: g.s + lead, s1: g.s + lead + long, x: face, side, y0: g.y - 3, y1: g.y + 5 })
    for (let i = 0; i < 6; i += 1) g.orb(g.s + lead + (long * (i + 1.2)) / 7, face - side * 0.6, g.y + 2 + Math.sin(((i + 1) / 7) * Math.PI) * 0.5)
    g.s += lead + long
    // The next wall is across from this one.
    side = side === 1 ? -1 : 1
  }
  g.s += g.far(0.42)
  g.slab('stone', { long: g.far(0.9), half: 2.4, x: many === 2 ? run.x : run.x * 0.6, y: Math.max(0, g.y - 0.6) })
}
