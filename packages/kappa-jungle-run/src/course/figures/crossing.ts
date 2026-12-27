import { between } from '../random'
import type { Grower } from '../grower'

/** A rope bridge with things on it. Room to breathe if you look where you are going. */
export function crossing(g: Grower): void {
  g.s += g.gap() * 0.8
  const many = 1 + Math.floor(g.random() * (1 + g.hard * 2))
  const apart = g.far(g.grade(1.35, 0.95))
  const bridge = g.slab('bridge', { long: apart * (many + 1.1), half: 2.1 })
  for (let n = 1; n <= many; n += 1) {
    const s = bridge.s0 + apart * n
    const kind = g.pick(['rock', 'root', 'branch'] as const)
    if (kind === 'rock') {
      const side = g.chance(0.5) ? 1 : -1
      g.block('rock', bridge, s, bridge.x + side * 1.05, 1)
      for (let i = -1; i <= 1; i += 1) g.orb(s + i * 1.6, bridge.x - side * 1.15, bridge.y + 1)
    } else {
      g.block(kind, bridge, s)
      const y = bridge.y + (kind === 'root' ? 2.3 : 0.6)
      for (let i = -1; i <= 1; i += 1) g.orb(s + i * between(g.random, 1.3, 1.6), bridge.x, y - (kind === 'root' ? Math.abs(i) * 0.35 : 0))
    }
  }
}
