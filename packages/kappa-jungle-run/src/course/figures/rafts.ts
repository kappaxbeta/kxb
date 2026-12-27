import { between } from '../random'
import type { Grower } from '../grower'

/** Slabs hanging from vines, drifting from side to side. Look where it is going, not where it is. */
export function rafts(g: Grower): void {
  const many = 2 + Math.floor(g.random() * 2)
  for (let n = 0; n < many; n += 1) {
    g.s += g.gap() * 0.86
    const raft = g.slab('raft', {
      long: Math.max(5, g.far(g.grade(0.75, 0.6))),
      half: g.grade(2, 1.65),
      x: g.aside(1.4),
      sway: { reach: g.grade(1.1, 2), rate: g.grade(1.1, 1.6), phase: between(g.random, 0, Math.PI * 2) },
    })
    g.orb((raft.s0 + raft.s1) / 2, raft.x, raft.y + 1, g.chance(0.3) ? 5 : 1)
  }
  g.s += g.gap() * 0.86
  g.slab('stone', { long: g.far(0.7), half: 2.4 })
}
