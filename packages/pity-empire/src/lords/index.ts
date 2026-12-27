import { cityPlan } from './mayor'
import { warPlan } from './general'
import type { Cue, Empire, Game } from '../sim/state'

/**
 * Whoever is in the chair when no person is.
 *
 * A lord sees what everybody sees and may do only what a command does. They
 * think once every second and a half, each on a beat of their own, first about
 * the city and then about the war. An empire whose person has stepped out is
 * played the same way, so a file made for two is a whole game for one.
 */
const EVERY = 15

export function think(game: Game, empire: Empire, cues: Cue[]): void {
  if ((game.tick + empire.id * 4) % EVERY !== 0) return
  cityPlan(game, empire, cues)
  warPlan(game, empire, cues)
}
