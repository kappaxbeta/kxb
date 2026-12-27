import { CELL_W, SHIP_Y } from './field'
import { alienBox, living } from './formation'
import type { Controls, Game } from './game'

/**
 * The attract-mode pilot: plays behind the cover until somebody presses PLAY.
 *
 * Not good, on purpose - an arcade cabinet's demo that never dies is a demo
 * nobody believes. It drifts under the nearest column, dodges a bomb only
 * once it is close, and fires whenever something is overhead, so it clears a
 * few rows, gets hit, and shows off the pity on the way down.
 */
export function pilot(g: Game, clock: number): Controls {
  const s = g.ship
  const f = g.formation

  // A bomb about to land on us: step aside, toward the roomier side.
  for (const b of g.bombs) {
    if (b.y > SHIP_Y - 46 && Math.abs(b.x - s.x) < 11) {
      const away = b.x > s.x ? -1 : 1
      return { move: away, target: null, fire: false }
    }
  }

  let goal = s.x
  if (g.prism) goal = g.prism.x + g.prism.dir * 22
  else {
    const alive = living(f)
    if (alive.length) {
      // The column whose centre is nearest, wobbled a little so it looks like a hand.
      let best = alive[0]
      for (const a of alive) if (Math.abs(alienBox(f, a).x - s.x) < Math.abs(alienBox(f, best).x - s.x)) best = a
      const b = alienBox(f, best)
      goal = b.x + b.w / 2 + Math.sin(clock * 1.7) * CELL_W * 0.4
    }
  }

  const overhead = living(f).some(a => {
    const b = alienBox(f, a)
    return s.x >= b.x - 1 && s.x <= b.x + b.w + 1
  })
  return { move: 0, target: goal, fire: overhead || !!g.prism }
}
