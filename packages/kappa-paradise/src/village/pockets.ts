import type { ItemId } from './catalogue'
import { STACK, type Slot, type Village } from './state'

/**
 * Pockets: a row of slots, each one sort of thing and how many.
 *
 * `give` answers how many went in, because the honest thing to do with the
 * third apple that does not fit is to leave it on the tree.
 */
export function give(village: Village, item: ItemId, count = 1): number {
  let left = count
  for (const slot of village.pockets) {
    if (left > 0 && slot?.item === item && slot.count < STACK) {
      const more = Math.min(left, STACK - slot.count)
      slot.count += more
      left -= more
    }
  }
  for (let index = 0; index < village.pockets.length && left > 0; index += 1) {
    if (village.pockets[index]) continue
    const more = Math.min(left, STACK)
    village.pockets[index] = { item, count: more }
    left -= more
  }
  return count - left
}

export const roomFor = (village: Village, item: ItemId): boolean => village.pockets.some((slot) => !slot || (slot.item === item && slot.count < STACK))

export function spend(village: Village, index: number, count = 1): boolean {
  const slot = village.pockets[index]
  if (!slot || slot.count < count) return false
  slot.count -= count
  if (slot.count === 0) {
    village.pockets[index] = null
    if (village.hand === index) village.hand = null
  }
  return true
}

export const held = (village: Village): Slot | null => (village.hand === null ? null : (village.pockets[village.hand] ?? null))

/** Takes a pocket in hand, or puts it away when it is the one already there. */
export function hold(village: Village, index: number | null): void {
  village.hand = index === null || index === village.hand || !village.pockets[index] ? null : index
}
