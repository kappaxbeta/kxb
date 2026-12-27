import { SHY, WATER, type Dir, type Room } from '../rules'

/** Words that depend on what happened. */
export const LEANS: Record<Dir, string> = { 0: 'AWAY FROM YOU', 1: 'TO THE RIGHT', 2: 'TOWARDS YOU', 3: 'TO THE LEFT' }
export const tilts = (count: number) => `${count} ${count === 1 ? 'tilt' : 'tilts'}`

/** Said once each, in the puzzle where it first matters. */
const HINTS: Record<number, string> = {
  1: 'Swipe, or use the arrow keys. The room tilts and everybody slides.',
  2: 'Whoever stops next to somebody holds on. Get all of them into one huddle.',
  3: 'You can take back as many tilts as you like.',
  [WATER]: 'Water. Nobody stops there, and nobody swims.',
  [SHY]: 'The one with the bag is screwed to the floor. Whoever holds on to it stays there too.',
}
export const hintFor = ({ no }: Room) => HINTS[no] ?? ''

/** What somebody says on finding out that there is somebody. */
const HELLOS = ['oh. hello', 'you too?', 'hi', 'is this seat taken', 'cold hands', 'finally', 'stay a bit', 'nice wheels'] as const
export const hello = (nth: number) => HELLOS[nth % HELLOS.length]

const FELL = ['Somebody fell in. We put them back and said nothing.', 'Splash. They would rather not talk about it.', 'That was the water. Everybody pretends it was not.'] as const
export const fell = (nth: number) => FELL[nth % FELL.length]

export function howItWent(turns: number, par: number, asked: boolean): string {
  if (asked) return `In ${tilts(turns)}, with a little pity. That is what it is for.`
  if (turns <= par) return `In ${tilts(turns)}. It cannot be done in fewer.`
  return `In ${tilts(turns)}. It can be done in ${par}, but who is counting.`
}

/** For the cover: how somebody has been doing. */
export function record(alone: number, helped: number): string {
  if (alone + helped === 0) return 'They are all standing on their own.'
  if (helped === 0) return `${alone} solved, all by yourself.`
  if (alone === 0) return `${helped} solved, with a little pity.`
  return `${alone + helped} solved, ${helped} of them with a little pity.`
}
