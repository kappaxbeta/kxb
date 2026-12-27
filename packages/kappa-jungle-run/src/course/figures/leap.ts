import { airtime } from '../body'
import type { Grower } from '../grower'

/** A leap off a high ledge: jump, flap, and hold on to the wings. */
export function leap(g: Grower): void {
  if (g.y < 4.5) {
    const up = 1.5
    for (let n = 0; n < 2; n += 1) {
      const gap = g.gap(up)
      const x = g.aside(1.8)
      g.arc(gap, x, up, 2)
      g.s += gap
      g.slab('stone', { long: Math.max(4, g.far(0.55)), x, y: g.y + up })
    }
  }
  g.slab('log', { long: g.far(0.45), half: 1.1 })
  const down = Math.min(g.y, 3.6)
  // One jump falls short of this; a jump and a flap do not, and gliding makes it comfortable.
  const gap = g.far(airtime(-down) + g.grade(0.28, 0.42))
  const x = g.aside(1.8)
  const many = 7
  for (let n = 1; n <= many; n += 1) {
    const at = n / (many + 1)
    g.orb(g.s + gap * at, g.x + (x - g.x) * at, g.y + 1 + Math.sin(at * Math.PI) * 2 - down * at * at, n === 4 ? 5 : 1)
  }
  g.s += gap
  g.slab('leaf', { long: g.far(0.9), half: 2.8, x, y: g.y - down })
}
