import type { Cue, Game, Level, Side } from '../sim/state'
import { build } from './janitor'
import { send } from './promoter'

/** Steps between two thoughts. Playing better is mostly thinking sooner. */
const PONDER: Record<Level, number> = { mild: 26, fair: 13, grim: 6 }

/** The computer, in whichever chair is empty. It only ever does what a person could have. */
export function think(game: Game, side: Side, cues: Cue[]): void {
  const chair = game.chairs[side]
  if (game.tick < chair.thinks) return
  chair.thinks = game.tick + PONDER[chair.level]
  if (side === 0) build(game, cues)
  else send(game, cues)
}
