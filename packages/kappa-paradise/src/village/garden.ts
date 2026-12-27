import { FLOWER_GROWN, FRUIT_EVERY, FRUIT_MOST, itemOf, sortOf, TREE_GROWN, treeOf, type ItemId } from './catalogue'
import { give, roomFor } from './pockets'
import type { Cue, Plant, Village } from './state'
import { freeAt, groundAt } from './where'

/**
 * The garden: what grows, how fast, and what comes off it.
 *
 * A plant is the item it was, a tile and an age. Everything else about it - is
 * it in bloom, how big is it drawn, is there fruit - is read off the age, so a
 * village that was away for a day needs one addition per plant to catch up.
 */
export const isTree = (plant: Pick<Plant, 'item'>): boolean => plant.item.startsWith('tree:')
const grownAt = (plant: Pick<Plant, 'item'>): number => (isTree(plant) ? TREE_GROWN : FLOWER_GROWN)
/** 0 just planted, 1 full size. */
export const sizeOf = (plant: Plant): number => Math.min(1, plant.age / grownAt(plant))
export const grown = (plant: Plant): boolean => plant.age >= grownAt(plant)

export function plant(village: Village, x: number, z: number, item: ItemId): Cue[] {
  const kind = itemOf(item)?.kind
  if (kind !== 'seed' && kind !== 'tree') return [{ type: 'no', why: 'That does not grow.' }]
  if (village.me.place !== 'village' || groundAt(village, 'village', x, z) !== 'grass') return [{ type: 'no', why: 'That wants grass under it.' }]
  if (!freeAt(village, 'village', x, z)) return [{ type: 'no', why: 'There is something there already.' }]
  const id = village.next++
  village.plants.push({ id, item, x, z, age: 0, fruit: 0, wait: 0 })
  return [{ type: 'planted', id }]
}

/** Time passing over every plant. Any amount at once: a frame, or three days away. */
export function grow(village: Village, seconds: number): void {
  for (const one of village.plants) {
    const before = one.age
    one.age += seconds
    const bears = isTree(one) && treeOf(sortOf(one.item))?.fruit
    if (!bears || one.age < TREE_GROWN || one.fruit > 0) continue
    // Whatever of this time came after it was full grown goes toward fruit. The first lot is there the moment it is.
    one.wait -= one.age - Math.max(before, TREE_GROWN)
    if (one.wait <= 0) {
      one.fruit = FRUIT_MOST
      one.wait = 0
    }
  }
}

/** Shakes a tree: what fits goes in the pockets and the rest stays up. */
export function shake(village: Village, tree: Plant): Cue[] {
  if (tree.fruit <= 0) return []
  const got = give(village, `fruit:${sortOf(tree.item)}`, tree.fruit)
  if (got === 0) return [{ type: 'no', why: 'Your pockets are full.' }]
  tree.fruit -= got
  if (tree.fruit === 0) tree.wait = FRUIT_EVERY
  return [{ type: 'shook', id: tree.id, fruit: got }]
}

/** Takes a plant out of the ground and back into a pocket, as what it was planted from. Its fruit comes along. */
export function dig(village: Village, one: Plant): Cue[] {
  if (!roomFor(village, one.item)) return [{ type: 'no', why: 'Your pockets are full.' }]
  const cues: Cue[] = one.fruit > 0 ? shake(village, one) : []
  if (one.fruit > 0) return cues
  give(village, one.item)
  village.plants = village.plants.filter((other) => other !== one)
  return [...cues, { type: 'picked', what: 'plant', x: one.x, z: one.z }]
}
