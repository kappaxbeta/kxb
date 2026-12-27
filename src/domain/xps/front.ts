import type { ArcadeGame } from '@/domain/xps/arcade'

/**
 * The games on the front page: three picked by hand, then the next few.
 *
 * The three have a line of their own in the landing dictionary, which is why
 * they are a union and not just strings: a fourth one without words in every
 * language does not compile.
 *
 * Everything comes out of `arcadeFrom`, so a game an operator took off the
 * shelf is gone from the front page too, and the rest keep the Arcade's order.
 */
export const FRONT_PICKS = ['pity-racer', 'kappa-digital', 'pity-golf'] as const

export type FrontPick = (typeof FRONT_PICKS)[number]

/** Two rows of four on a monitor, four rows of two on a phone. */
const MORE = 8

export interface FrontArcade {
  picks: (ArcadeGame & { id: FrontPick })[]
  more: ArcadeGame[]
  /** How many there are behind the Browse button, these included. */
  total: number
}

export function frontArcade(games: readonly ArcadeGame[]): FrontArcade {
  const picks = FRONT_PICKS.flatMap((id) => {
    const game = games.find((one) => one.id === id)
    return game ? [{ ...game, id }] : []
  })
  const more = games
    // The small ones are mostly picture, so a game without one waits in the Arcade.
    .filter((game) => game.cover !== null && !picks.some((pick) => pick.id === game.id))
    .slice(0, MORE)
  return { picks, more, total: games.length }
}
