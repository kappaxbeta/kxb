import type { Game } from './game'
import type { Random } from './random'
import { DEPTH } from './sea'

/**
 * Anglers made of a few numbers: one fishes behind the cover until somebody
 * presses PLAY, and a row of them fish for `scripts/tune.ts`, which is where
 * the balance comes from.
 *
 * The one behind the cover never goes deep: the picture on the box is the sun,
 * the pier and somebody with a fish on, and not the way down.
 */
export interface Habits {
  /** Seconds between seeing a fish run and doing something about it. */
  reaction: number
  /** Lets go above this much tension, whatever the fish is doing. */
  nerve: number
  /** How deep it goes looking, as parts of the depth. */
  depth: readonly [number, number]
}

export const HABITS = {
  sharp: { reaction: 0.22, nerve: 0.86, depth: [0.4, 0.95] },
  fair: { reaction: 0.42, nerve: 0.9, depth: [0.2, 0.7] },
  shy: { reaction: 0.42, nerve: 0.9, depth: [0.06, 0.25] },
  sleepy: { reaction: 0.75, nerve: 1, depth: [0.1, 0.6] },
  /** The one on the box: stays near the top, where the sun is. */
  cover: { reaction: 0.42, nerve: 0.9, depth: [0.06, 0.13] },
} as const satisfies Record<string, Habits>

export type Angler = (g: Game, dt: number) => boolean

export function angler(habits: Habits, rng: Random): Angler {
  let power = 0
  let depth = 0
  let patience = 0
  let jig = 0
  let seen = 0
  let slackening = false
  let late = 0
  return (g, dt) => {
    switch (g.phase) {
      case 'ready':
        power = 0.15 + rng() * 0.8
        depth = (habits.depth[0] + (habits.depth[1] - habits.depth[0]) * rng()) * DEPTH
        patience = 9
        // Let go for a frame first: only a fresh press starts a cast.
        return !g.held
      case 'winding':
        return g.power < power && g.winding > 0
      case 'sinking':
        if (g.hook.y >= depth - 6) patience -= dt
        if (patience < 0) return true
        // Down to the depth, then up and down around it, which is also what makes a hook interesting.
        if (g.hook.y < depth - 14) jig = 0
        else if (g.hook.y > depth) jig = 1
        seen = 0
        return jig === 1
      case 'fighting': {
        const fight = g.fight!
        const alarmed = fight.mood !== 'calm'
        // Nobody is equally awake twice.
        if (!alarmed) late = habits.reaction * (0.6 + rng())
        seen = alarmed ? seen + dt : 0
        if (fight.tension > habits.nerve) slackening = true
        if (fight.tension < 0.45) slackening = false
        return !(alarmed && seen > late) && !slackening
      }
      default:
        return false
    }
  }
}
