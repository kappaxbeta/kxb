import { loves, nameOf, sortOf, type Item, type Who, type Writer } from '../../village'
import { butterfly } from './butterfly'
import { cowgirl } from './cowgirl'
import { dragon } from './dragon'
import type { Pen } from './pen'
import { topicOf, wordOf } from './topic'
import { turtle } from './turtle'

export const PENS: Record<Who, Pen> = { dragon, turtle, butterfly, cowgirl }

/** What somebody has to say about a present, face to face or in a letter. */
export function onGift(who: Who, item: Item): string {
  const { gift } = PENS[who]
  const name = nameOf(item).toLowerCase()
  const sort = sortOf(item)
  // Nobody is ever given one of these; see `receive` in ../../village/post.
  if (sort === 'treat') return gift.thing.replace('{gift}', name)
  return (loves(who, item) ? gift.loved : gift[sort]).replace('{gift}', name).replace('{GIFT}', name.toUpperCase())
}

/** Writes a letter to the player. */
export const write: Writer = ({ who, why, text, gift, back, roll }) => {
  const pen = PENS[who]
  const some = (lines: readonly string[]) => lines[Math.floor(roll() * lines.length)]
  const parts = [some(pen.hail)]
  if (why === 'hello') parts.push(pen.hello)
  if (why === 'news') parts.push(some(pen.news))
  if (why === 'answer' && text) parts.push(some(pen.on[topicOf(text)]).replaceAll('{word}', wordOf(text)))
  if (gift) parts.push(onGift(who, gift))
  if (back && why !== 'hello') parts.push(pen.back)
  parts.push(pen.bye)
  return parts.join('\n\n')
}
