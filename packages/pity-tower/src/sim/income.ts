import { dawnOf, type Game, type Level } from './state'

/** What each side earns a second, and how much hype fits in the room. */
const HANDICAP: Record<Level, number> = { mild: 0.64, fair: 1, grim: 1.35 }
/** Only the computer is paid by how well it plays. People are all paid the same. */
const help = (game: Game, side: 0 | 1): number => {
  const chair = game.chairs[side]
  return chair.person === null ? HANDICAP[chair.level] : 1
}

export const coinsPerSecond = (game: Game): number => (2.7 + 3.1 * dawnOf(game)) * help(game, 0)
export const hypePerSecond = (game: Game): number => (3.8 + 6.2 * dawnOf(game) + game.buzz) * help(game, 1)
export const hypeRoom = (game: Game): number => Math.round(110 + 190 * dawnOf(game))
/** What a guest of this price adds to `buzz`. It wears out as the night does: buzz early is buzz for longer. */
export const buzzOf = (game: Game, cost: number): number => cost * 0.0012 * Math.max(0, 1 - game.buzz / 4)
