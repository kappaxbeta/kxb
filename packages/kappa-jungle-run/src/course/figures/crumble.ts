import type { Grower } from '../grower'

/** Cracked temple tiles with hardly a gap between them, which is the trap: they do not wait. */
export function crumble(g: Grower): void {
  const many = 4 + Math.floor(g.random() * 4)
  g.s += g.gap() * 0.85
  for (let n = 0; n < many; n += 1) {
    if (n > 0) g.s += g.chance(0.35) ? g.gap() * 0.8 : 0.5
    const tile = g.slab('crumble', { long: Math.max(3.4, g.far(g.grade(0.45, 0.36))), half: g.grade(1.9, 1.5), x: g.aside(1.3), y: Math.max(0, g.y - (g.chance(0.3) ? 0.5 : 0)) })
    g.orb((tile.s0 + tile.s1) / 2, tile.x, tile.y + 1)
  }
  g.s += g.gap() * 0.85
  g.slab('stone', { long: g.far(0.7), half: 2.3 })
}
