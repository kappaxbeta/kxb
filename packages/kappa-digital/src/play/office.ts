import type { Village } from '../village'
import type { Desktop } from './desk'
import type { Sound } from './sound'

/** What the desk lends to whoever runs one part of the village for it: ./post-office, ./builder and ./workshop. */
export interface Office {
  readonly sound: Sound
  village(): Village
  read(): Desktop
  /** Draws the screens again, with this much of them different. */
  show(part?: Partial<Desktop>): void
  /** Something in the village is not as it was: draw it, count the signal, and save it soon. */
  changed(): void
  say(text: string): void
  /** Lets go of what is in hand when there is none of it left. */
  empty(): void
  /** Bright bits flying about, around the player unless told where. */
  burst(colour: string, count: number, at?: { x: number; y: number; z: number }): void
}
