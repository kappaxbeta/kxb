import { t, type Said } from '../german'
import { SHY, WATER, type Dir, type Room } from '../rules'

/** Words that depend on what happened. */
const LEANS: Record<Dir, Said> = { 0: 'TILT IT AWAY FROM YOU', 1: 'TILT IT TO THE RIGHT', 2: 'TILT IT TOWARDS YOU', 3: 'TILT IT TO THE LEFT' }
export const leaning = (dir: Dir) => t(LEANS[dir])
export const tilts = (count: number) => t(count === 1 ? '{n} tilt' : '{n} tilts', { n: count })

/** Said once each, in the puzzle where it first matters. */
const HINTS: Record<number, Said> = {
  1: 'Swipe, or use the arrow keys. The room tilts and everybody slides.',
  2: 'Whoever stops next to somebody holds on. Get all of them into one huddle.',
  3: 'You can take back as many tilts as you like.',
  [WATER]: 'Water. Nobody stops there, and nobody swims.',
  [SHY]: 'The one with the bag is screwed to the floor. Whoever holds on to it stays there too.',
}
export const hintFor = ({ no }: Room) => t.any(HINTS[no] ?? '')

/** What somebody says on finding out that there is somebody. */
const HELLOS = ['oh. hello', 'you too?', 'hi', 'is this seat taken', 'cold hands', 'finally', 'stay a bit', 'nice wheels'] as const
export const hello = (nth: number) => t(HELLOS[nth % HELLOS.length])

const FELL = ['Somebody fell in. We put them back and said nothing.', 'Splash. They would rather not talk about it.', 'That was the water. Everybody pretends it was not.'] as const
export const fell = (nth: number) => t(FELL[nth % FELL.length])

export function howItWent(turns: number, par: number, asked: boolean): string {
  if (asked) return t(turns === 1 ? 'In {n} tilt, with a little pity. That is what it is for.' : 'In {n} tilts, with a little pity. That is what it is for.', { n: turns })
  if (turns <= par) return t(turns === 1 ? 'In {n} tilt. It cannot be done in fewer.' : 'In {n} tilts. It cannot be done in fewer.', { n: turns })
  return t('In {n} tilts. It can be done in {par}, but who is counting.', { n: turns, par })
}

/** For the cover: how somebody has been doing. */
export function record(alone: number, helped: number): string {
  if (alone + helped === 0) return t('They are all standing on their own.')
  if (helped === 0) return t('{n} solved, all by yourself.', { n: alone })
  if (alone === 0) return t('{n} solved, with a little pity.', { n: helped })
  return t('{n} solved, {helped} of them with a little pity.', { n: alone + helped, helped })
}
