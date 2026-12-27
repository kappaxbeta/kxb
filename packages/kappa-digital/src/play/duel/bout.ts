import type { Run } from '@kxb/pity-deck/rules'
import type { Who } from '../../village'

export type Seat = 'you' | 'them'
/** A number floating off somebody. */
export interface Pop {
  id: number
  who: Seat
  text: string
  tone: 'hit' | 'block' | 'good' | 'odd'
}
/** A card fight, as the screen draws it. */
export interface Bout {
  /** A neighbour, or `null` for another player. */
  who: Who | null
  name: string
  /** How it looks right now, which may be a few blows behind the truth. */
  run: Run
  /** Hands off: they are moving, or something is still landing. */
  busy: boolean
  /** Against another player: whether it is them we are waiting for. */
  theirs: boolean
  says: string | null
  tells: { id: number; text: string } | null
  pops: readonly Pop[]
  /** The card that has just been played, held up for everybody to see. */
  cast: { id: number; card: string; who: Seat } | null
  result: { won: boolean; bits: number; offer: string[]; feigned: boolean } | null
}
/** Somebody asks for a fight, or waits to hear whether they get one. */
export interface Dare {
  id: string
  name: string
  match: number
  ours: boolean
}
