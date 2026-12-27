import { give, have, kindOf, needsOf, priceOf, sortOf, STOCK, worthOf } from './items'
import { neighbours } from './land'
import { dice } from './random'
import type { Item, Letter, Village, Who } from './state'

/**
 * The post. A letter to a neighbour is answered after a while by the wall
 * clock, and a present by a present. Now and then somebody writes first.
 *
 * What is in a letter is not decided here: whoever delivers it hands in
 * somebody who can write.
 */
export const LONGEST = 280
export const KEEPS = 30
/** At the player's own door. */
export const MAILBOX = { x: -7, z: -5 } as const

export const PAPERS = ['Peach', 'Pool', 'Checker', 'Midnight'] as const
export const WRAPS = [
  { name: 'Sunset', paper: '#ff71ce', ribbon: '#fffb96' },
  { name: 'Lagoon', paper: '#01cdfe', ribbon: '#ffffff' },
  { name: 'Arcade', paper: '#7a4dff', ribbon: '#05ffa1' },
  { name: 'Marble', paper: '#f4ecff', ribbon: '#ff3f7f' },
] as const

const LOVES: Record<Who, readonly string[]> = {
  dragon: ['bust', 'ruin', 'cabinet', 'peach', 'plum'],
  turtle: ['telly', 'tower', 'fern', 'palm', 'melon'],
  butterfly: ['lamp', 'orb', 'sign', 'rose', 'lily'],
  cowgirl: ['boombox', 'fence', 'tub', 'lemon', 'daisy'],
}
export const loves = (who: Who, item: Item): boolean => sortOf(item) !== 'seed' && LOVES[who].includes(kindOf(item))

/** What somebody has to go by when they write to the player. */
export interface Occasion {
  who: Who
  /** An answer to a letter, a thank-you for a present handed over, a first hello, or simply news. */
  why: 'answer' | 'thanks' | 'hello' | 'news'
  text: string
  gift?: Item
  /** What they have wrapped up for the player. */
  back?: Item
  roll: () => number
}
export type Writer = (occasion: Occasion) => string

export const writing = (village: Village, who: Who): boolean => village.sent.some((one) => one.to === who)
export const unread = (village: Village): number => village.mail.filter((one) => !one.read).length
export const parcels = (village: Village): Letter[] => village.mail.filter((one) => one.gift)

/** Takes a present out of the pocket, for good. */
function receive(village: Village, who: Who, item: Item): boolean {
  // What the robot sells stays between the robot and whoever bought it.
  if (have(village, item) < 1 || sortOf(item) === 'treat') return false
  give(village, item, -1)
  village.fond[who] = Math.min(99, (village.fond[who] ?? 0) + (loves(who, item) ? 3 : 1))
  // Furniture is given pride of place in their house.
  if (sortOf(item) === 'thing') village.shelf[who] = kindOf(item)
  return true
}

/** Puts a letter in the post, with or without a present in it. One at a time to each: they are still reading the last. */
export function post(village: Village, to: Who, text: string, gift: Item | undefined, now: number): boolean {
  const words = text.trim().slice(0, LONGEST)
  if ((!words && !gift) || writing(village, to) || !neighbours(village.me.kind).includes(to)) return false
  if (gift && !receive(village, to, gift)) return false
  village.sent.push({ to, text: words, gift, due: now + answerIn(village, to) })
  return true
}
/** Hands a present over in person. They say something at once, and write a thank-you when nothing else is on its way. */
export function present(village: Village, to: Who, item: Item, now: number): boolean {
  if (!receive(village, to, item)) return false
  if (!writing(village, to)) village.sent.push({ to, text: '', gift: item, due: now + answerIn(village, to), hand: true })
  return true
}
const answerIn = (village: Village, who: Who): number => 45_000 + dice(village.seed + village.next + who.length)() * 60_000

/** Something of about the same worth, a little better from a friend, and never what the vendor does not have yet. */
function inReturn(village: Village, who: Who, given: Item, roll: () => number): Item {
  const most = Math.max(20, worthOf(given) * 1.6 + Math.min(40, village.fond[who] ?? 0))
  const could = STOCK.filter((item) => needsOf(item) <= village.peak && priceOf(item) <= most && item !== `thing:${kindOf(given)}`)
  const good = could.filter((item) => priceOf(item) >= most * 0.4)
  const from = good.length > 0 ? good : could
  return from[Math.floor(roll() * from.length)]
}

function keep(village: Village, letter: Omit<Letter, 'id' | 'read'>): Letter | null {
  if (village.mail.length >= KEEPS) {
    // The oldest that has been read and has nothing left in it makes room.
    const old = village.mail.findIndex((one) => one.read && !one.gift)
    if (old < 0) return null
    village.mail.splice(old, 1)
  }
  const made: Letter = { ...letter, id: village.next++, read: false }
  village.mail.push(made)
  return made
}

const NEWS_EVERY = 9 * 60_000
/** Whatever has arrived by now. */
export function deliver(village: Village, now: number, write: Writer): Letter[] {
  const came: Letter[] = []
  for (const sent of village.sent.filter((one) => one.due <= now)) {
    const roll = dice(village.seed ^ Math.floor(sent.due))
    const back = sent.gift && inReturn(village, sent.to, sent.gift, roll)
    const text = write({ who: sent.to, why: sent.hand ? 'thanks' : 'answer', text: sent.text, gift: sent.gift, back, roll })
    const letter = keep(village, { from: sent.to, text, paper: Math.floor(roll() * PAPERS.length), wrap: Math.floor(roll() * WRAPS.length), at: now, gift: back })
    // A full mailbox: it stays in the post until there is room.
    if (!letter) continue
    village.sent = village.sent.filter((one) => one !== sent)
    came.push(letter)
  }
  if (now < village.news) return came
  const first = village.news > 0 && village.mail.length === 0 && village.sent.length === 0 && Object.keys(village.fond).length === 0
  village.news = now + NEWS_EVERY
  // Nobody comes back from a week away to a sack of post.
  if (unread(village) > 2) return came
  const roll = dice(village.seed ^ Math.floor(now))
  const people = neighbours(village.me.kind)
  const who = people[Math.floor(roll() * people.length)]
  const back: Item | undefined = first ? 'thing:lamp' : roll() < 0.35 ? inReturn(village, who, 'fruit:peach', roll) : undefined
  const letter = keep(village, { from: who, text: write({ who, why: first ? 'hello' : 'news', text: '', back, roll }), paper: Math.floor(roll() * PAPERS.length), wrap: Math.floor(roll() * WRAPS.length), at: now, gift: back })
  return letter ? [...came, letter] : came
}

/** Takes what is in the parcel, once. */
export function unwrap(village: Village, id: number): Item | null {
  const letter = village.mail.find((one) => one.id === id)
  if (!letter?.gift) return null
  const { gift } = letter
  give(village, gift)
  delete letter.gift
  return gift
}
export function readLetter(village: Village, id: number): void {
  const letter = village.mail.find((one) => one.id === id)
  if (letter) letter.read = true
}
/** Throws a letter away. What was still wrapped is not thrown away with it. */
export function tear(village: Village, id: number): void {
  unwrap(village, id)
  village.mail = village.mail.filter((one) => one.id !== id)
}
