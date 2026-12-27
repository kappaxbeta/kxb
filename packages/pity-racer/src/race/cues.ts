import type { Item } from './items'
import type { Shot } from './shots'

/**
 * Everything that happens in a race, as a list of what happened.
 *
 * The rules push these and never ask who is listening: noise, sparks, words on
 * the screen and the wire all read the same list. `here` says whether it was
 * decided on this machine, which is how the wire knows not to repeat gossip.
 */
export type Cue = { here: boolean } & (
  | { type: 'light'; left: number }
  | { type: 'started' }
  | { type: 'go' }
  | { type: 'boost'; who: string; why: 'pad' | 'nitro' | 'drift' | 'start' | 'tow' }
  | { type: 'box'; who: string; box: number }
  | { type: 'item'; who: string; item: Item }
  | { type: 'used'; who: string; item: Item }
  | { type: 'shot'; shot: Shot }
  | { type: 'hit'; who: string; by: string; shot: string | null; blocked: boolean }
  | { type: 'storm'; by: string }
  | { type: 'bump'; who: string; hard: number; side: number }
  | { type: 'hop'; who: string }
  | { type: 'lap'; who: string; lap: number; time: number; best: boolean }
  | { type: 'finish'; who: string; time: number }
  | { type: 'over' }
)
