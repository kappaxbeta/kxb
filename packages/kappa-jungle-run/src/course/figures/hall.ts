import type { Grower } from '../grower'

/** A temple corridor: over, under, over. One long floor, so the only thing that can go wrong is you. */
export function hall(g: Grower): void {
  g.s += g.gap() * 0.8
  const many = 2 + Math.floor(g.random() * (1 + g.hard * 2.5))
  const apart = g.far(g.grade(1.25, 0.88))
  const floor = g.slab('stone', { long: apart * (many + 0.9), half: 2.2, x: g.x * 0.6 })
  let over = g.chance(0.5)
  for (let n = 1; n <= many; n += 1) {
    const s = floor.s0 + apart * n
    g.block(over ? 'root' : 'branch', floor, s)
    g.orb(s, floor.x, floor.y + (over ? 2.4 : 0.55), g.chance(0.2) ? 5 : 1)
    g.orb(s - apart / 2, floor.x, floor.y + 1)
    over = g.chance(0.8) ? !over : over
  }
}
