import { airtime, BOUNCE } from '../body'
import type { Grower } from '../grower'

/** A cap, from edge to edge. */
const CAP = 4.2

/** Mushrooms throw you. One to three of them, each a storey up or down, then solid ground. */
export function mushrooms(g: Grower): void {
  const many = 1 + Math.floor(g.random() * 2.4)
  let push: number | null = null
  for (let n = 0; n <= many; n += 1) {
    const last = n === many
    const up = push === null ? g.step(0.8) : g.y > 5.5 ? -2 : 1.2
    // It throws from wherever it is landed on, so the gap has to be good from the near edge too.
    const gap = push === null ? g.gap(up) : g.far(airtime(up, BOUNCE) * 0.92) - CAP
    const x = g.aside(push === null ? 1.6 : 2.6)
    g.arc(gap, x, up, push === null ? 2 : 5, push ?? 12)
    g.s += gap
    if (last) {
      g.slab('stone', { long: g.far(0.8), half: 2.3, x, y: g.y + up })
    } else {
      g.slab('mushroom', { long: CAP, half: 2, x, y: g.y + up })
      push = BOUNCE
    }
  }
}
