import type { Random } from '../track'

/**
 * What comes out of a box, and why the leader keeps getting mines.
 *
 * The pity is all in this table: the weights slide with your place in the
 * field, so the front gets something to defend with and the back gets a way
 * home. Nobody is slowed down for being good.
 */

export type Item = 'nitro' | 'triple' | 'pulse' | 'seeker' | 'mine' | 'shield' | 'star' | 'storm'

export const ITEMS: Record<Item, { label: string; hint: string; colour: string; first: number; last: number }> = {
  nitro: { label: 'NITRO', hint: 'one burst of speed', colour: '#ffd84a', first: 2.5, last: 2 },
  triple: { label: 'NITRO ×3', hint: 'three bursts', colour: '#ff9a3d', first: 0, last: 4 },
  pulse: { label: 'PULSE', hint: 'fires straight ahead', colour: '#3dffb0', first: 2.5, last: 1.5 },
  seeker: { label: 'SEEKER', hint: 'hunts the car in front', colour: '#ff3d6e', first: 0.4, last: 3 },
  mine: { label: 'MINE', hint: 'leave it behind you', colour: '#c05cff', first: 4, last: 0 },
  shield: { label: 'SHIELD', hint: 'takes one hit', colour: '#4df3ff', first: 3, last: 0.5 },
  star: { label: 'OVERDRIVE', hint: 'fast, and nothing hurts', colour: '#ffffff', first: 0, last: 2.6 },
  storm: { label: 'STORM', hint: 'slows everybody else', colour: '#8f7dff', first: 0, last: 1.3 },
}
export const ITEM_NAMES = Object.keys(ITEMS) as Item[]

/** `behind` is 0 for whoever leads and 1 for whoever is last. */
export function drawItem(random: Random, behind: number): Item {
  const weights = ITEM_NAMES.map((name) => ITEMS[name].first + (ITEMS[name].last - ITEMS[name].first) * behind)
  let left = random() * weights.reduce((a, b) => a + b, 0)
  for (let index = 0; index < weights.length; index += 1) {
    left -= weights[index]
    if (left < 0) return ITEM_NAMES[index]
  }
  return 'nitro'
}
