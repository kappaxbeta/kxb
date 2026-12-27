import type { Grower } from '../grower'

/** Stepping stones: the alphabet everything else is spelled with. */
export function steps(g: Grower): void {
  const many = 2 + Math.floor(g.random() * 3)
  for (let n = 0; n < many; n += 1) {
    const up = g.step(1.1)
    const gap = g.gap(up)
    const x = g.aside(2.6)
    if (g.chance(0.6)) g.arc(gap, x, up, 3)
    g.s += gap
    g.slab(g.chance(0.25) ? 'leaf' : 'stone', { long: Math.max(4, g.far(g.grade(0.75, 0.5))), x, y: g.y + up })
  }
}
