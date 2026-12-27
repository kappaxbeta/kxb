import type { BeastKind } from './beasts'
import type { Spot } from './grid'
import type { Thing } from './things'

/**
 * What a turn was made of, in order, for whoever draws it and whoever makes
 * the noise. The rules never read these back.
 *
 * `who` is 0 for you, a beast's id, or minus a ghost's number.
 */
export type Happening =
  | { type: 'room' }
  | { type: 'step'; who: number; to: Spot }
  | { type: 'bump'; who: number; to: Spot }
  | { type: 'wait' }
  /** From here on it is this side's go. */
  | { type: 'go'; side: 'ghosts' | 'beasts' }
  | { type: 'strike'; who: number; kind: BeastKind; tiles: Spot[]; dash?: Spot }
  | { type: 'hurt'; who: number; n: number; at: Spot }
  | { type: 'gone'; who: number; kind: BeastKind; at: Spot }
  | { type: 'saved'; by: 'wrap' | number }
  | { type: 'heart'; n: number; by?: number }
  | { type: 'favour'; who: number; on: number; at: Spot }
  | { type: 'drift'; who: number }
  | { type: 'shoved'; who: number; to: Spot }
  | { type: 'call'; who: number; ids: number[] }
  /** Somebody walked in, because it is taking so long. */
  | { type: 'late'; ids: number[] }
  | { type: 'clear' }
  | { type: 'took'; thing: Thing }
  | { type: 'dead'; by: BeastKind | 'self' }
  | { type: 'out' }
