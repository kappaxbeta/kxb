import { itemOf, STOCK, type ItemId } from './catalogue'
import { castOf } from './cast'
import { give, roomFor, spend } from './pockets'
import { dayOf, type Cue, type Village } from './state'

/**
 * The stall on the square, and the neighbours' presents.
 *
 * Shells are made by selling what grows and spent on what does not. There is
 * no way to run out for good: a tree carries again, and the neighbours hand
 * over a seed a day to anybody who says hello.
 */
export function buy(village: Village, item: ItemId): Cue[] {
  const kind = itemOf(item)
  if (!kind || kind.price <= 0 || !STOCK.includes(item)) return [{ type: 'no', why: 'The stall does not have that.' }]
  if (village.shells < kind.price) return [{ type: 'no', why: 'Not enough shells.' }]
  if (!roomFor(village, item)) return [{ type: 'no', why: 'Your pockets are full.' }]
  village.shells -= kind.price
  give(village, item)
  return [{ type: 'trade', bought: true }]
}

export function sell(village: Village, index: number, count = 1): Cue[] {
  const slot = village.pockets[index]
  const kind = slot && itemOf(slot.item)
  if (!slot || !kind) return []
  const many = Math.min(count, slot.count)
  spend(village, index, many)
  village.shells += kind.worth * many
  return [{ type: 'trade', bought: false }]
}

const PRESENTS: readonly ItemId[] = ['seed:daisy', 'seed:tulip', 'seed:cosmos', 'seed:violet', 'seed:butter', 'tree:pine', 'seed:sunny', 'tree:apple']

/** Once a day, from each of them, to whoever comes and talks. */
export function greet(village: Village, who: 'stall' | 'west' | 'east'): Cue[] {
  const today = dayOf(village)
  if (who === 'stall' || village.gifts[who] === today) return []
  const cast = castOf(village.me)
  const item = PRESENTS[(today * 3 + cast.findIndex((one) => one.id === who) * 5 + village.seed) % PRESENTS.length]
  if (!roomFor(village, item)) return []
  village.gifts[who] = today
  give(village, item)
  return [{ type: 'gift', item }]
}
