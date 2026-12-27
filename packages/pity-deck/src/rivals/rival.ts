/**
 * What a rival is: health, and a round of moves it goes through in order.
 *
 * In order and not at random, on purpose. What it does next is always shown,
 * and what it does after that can be learned - which is what makes the second
 * try at the same rival better than the first, before the pity card.
 */
export type Move =
  | { do: 'hit'; n: number; times?: number }
  | { do: 'guard'; n: number }
  | { do: 'hype'; n: number }
  | { do: 'static'; n: number }
  | { do: 'heal'; n: number }
  /** Slips flyers into your deck. */
  | { do: 'junk'; n: number }

export interface Turn {
  /** What it calls this. */
  name: string
  moves: readonly Move[]
}

export interface Rival {
  id: string
  name: string
  /** Which of the three acts it stands in, 1 to 3. Later ones have better cards to give. */
  act: 1 | 2 | 3
  boss?: true
  health: number
  turns: readonly Turn[]
  talk: {
    hello: string
    /** Said when you come back for another go. */
    again: string
    /** Said when it is nearly beaten. */
    low: string
    /** Said when it is beaten. */
    beaten: string
    /** Said when it beat you, by how sorry it is: barely, very, utterly. */
    sorry: readonly [string, string, string]
  }
}
