import { clamp } from '../random'
import type { Grower } from '../grower'

/** Two ways on: a wide low one, and a narrow high one with the good stuff on it. */
export function fork(g: Grower): void {
  const start = g.slab('stone', { long: g.far(0.6), half: 2.6 })
  const side = g.x > 0 ? -1 : 1
  const highX = clamp(g.x + side * 3.9, -5, 5)
  const highY = g.y + 1.7
  const gap = g.gap(1.7) * 0.8
  const from = g.s + gap
  let s = from
  for (let n = 0; n < 3; n += 1) {
    const long = g.far(0.6)
    const at = g.s
    g.s = s
    const beam = g.slab('log', { long, half: 0.95, x: highX, y: highY, extra: true })
    g.s = at
    g.row(beam, 3)
    if (n === 2) g.orb(beam.s1 - 0.6, highX, highY + 1.1, 10)
    s += long + g.far(0.36)
  }
  // The low way is one long stroll underneath it.
  const end = s - g.far(0.36)
  g.s += gap * 0.9
  const x = start.x - side * 0.6
  const low = g.slab('bridge', { long: end - g.s - g.far(0.1), half: 2, x })
  g.row(low, 3)
  if (g.hard > 0.2) g.block('rock', low, low.s0 + (low.s1 - low.s0) * 0.6, x + side * 0.9, 0.9)
  g.s += g.gap() * 0.8
  g.slab('stone', { long: g.far(0.9), half: 3, x: (x + highX) / 2 })
}
