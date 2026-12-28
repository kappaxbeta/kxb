import { t } from '../german'
import { PLANTS } from './plants'
import type { Item, Village } from './state'
import { THINGS } from './things'
import { isTreat, TREATS } from './treats'

/** What an item is, read from its one word. */
export const sortOf = (item: Item) => item.slice(0, item.indexOf(':')) as 'seed' | 'flower' | 'fruit' | 'thing' | 'treat'
export const kindOf = (item: Item): string => item.slice(item.indexOf(':') + 1)
export const cropOf = (kind: string): Item => `${PLANTS[kind].tree ? 'fruit' : 'flower'}:${kind}`

export function nameOf(item: Item): string {
  const kind = kindOf(item)
  if (sortOf(item) === 'thing') return t.any(THINGS[kind].name)
  if (isTreat(kind)) return t.any(TREATS[kind].name)
  return t.any(sortOf(item) === 'seed' ? `${PLANTS[kind].name} ${PLANTS[kind].tree ? 'sapling' : 'seed'}` : PLANTS[kind].crop)
}
export function isItem(word: unknown): word is Item {
  if (typeof word !== 'string') return false
  const [sort, kind, more] = word.split(':')
  if (more !== undefined || !kind) return false
  if (sort === 'thing') return Object.hasOwn(THINGS, kind)
  if (sort === 'treat') return isTreat(kind)
  if (!Object.hasOwn(PLANTS, kind)) return false
  return sort === 'seed' || sort === (PLANTS[kind].tree ? 'fruit' : 'flower')
}

export const have = (village: Village, item: Item): number => village.pockets[item] ?? 0
export function give(village: Village, item: Item, count = 1): void {
  const now = Math.min(999, have(village, item) + count)
  if (now > 0) village.pockets[item] = now
  else delete village.pockets[item]
}

const offer = (item: Item): { price: number; needs: number } => {
  const kind = kindOf(item)
  if (isTreat(kind)) return { price: TREATS[kind].price, needs: 1 }
  return sortOf(item) === 'thing' ? THINGS[kind] : PLANTS[kind]
}
export const priceOf = (item: Item): number => offer(item).price
export const needsOf = (item: Item): number => offer(item).needs
/** What the vendor gives for one. Furniture and seeds go back for half. */
export const worthOf = (item: Item): number =>
  sortOf(item) === 'fruit' || sortOf(item) === 'flower' ? PLANTS[kindOf(item)].worth : Math.floor(priceOf(item) / 2)

export const STOCK: readonly Item[] = [
  ...Object.keys(PLANTS).map((kind): Item => `seed:${kind}`),
  ...Object.keys(THINGS).map((kind): Item => `thing:${kind}`),
]

export function buy(village: Village, item: Item): boolean {
  if (village.bits < priceOf(item) || village.peak < needsOf(item)) return false
  village.bits -= priceOf(item)
  give(village, item)
  return true
}
export function sell(village: Village, item: Item, count = 1): number {
  const sold = Math.min(count, have(village, item))
  give(village, item, -sold)
  village.bits += sold * worthOf(item)
  return sold * worthOf(item)
}
