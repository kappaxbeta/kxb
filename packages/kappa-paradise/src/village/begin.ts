import { FRUIT_MOST, TREE_GROWN, FLOWER_GROWN, FLOWERS, treeOf } from './catalogue'
import { clear, landOf, SHORE, WOODS } from './land'
import { give } from './pockets'
import { pick, upTo, type Dice } from './random'
import { DAY, POCKETS, VERSION, type Critter, type PlaceId, type Village } from './state'
import { freeAt } from './where'

/**
 * A village on its first morning.
 *
 * Not an empty field: a field teaches nothing. There are trees with fruit on
 * them, so the first thing anybody does is shake one; a bench on the square, so
 * sitting is found by walking into it; and enough in the pockets to plant a
 * flower before ever seeing the stall.
 */
const WILD_TREES = ['apple', 'apple', 'apple', 'pear', 'pear', 'orange', 'plum', 'pine', 'pine', 'blossom', 'maple'] as const

export function begin(seed: number, kind: Critter, colour: string): Village {
  const land = landOf(seed)
  const village: Village = {
    v: VERSION,
    seed,
    // Eight in the morning.
    clock: DAY / 3,
    me: { kind, colour, place: 'village', x: land.spawn.x, z: land.spawn.z, face: 0, pose: 'up', on: null, back: null },
    shells: 300,
    pockets: new Array(POCKETS).fill(null),
    hand: null,
    plants: [],
    things: [],
    next: 1,
    gifts: {},
  }
  give(village, 'seed:tulip', 3)
  give(village, 'seed:daisy', 3)
  give(village, 'tree:apple', 1)
  give(village, 'thing:lantern', 1)

  const put = (place: PlaceId, item: string, x: number, z: number, turn = 0, fixed = false) =>
    village.things.push({ id: village.next++, item: `thing:${item}`, place, x, z, turn, ...(fixed ? { fixed } : {}) })
  put('village', 'bench', 19, 13)
  put('village', 'blanket', 12, SHORE + 2)
  // Your own house: a bed, and room for everything else.
  put('home', 'bed', 6, 1)
  put('home', 'rug', 3, 2)
  put('home', 'lamp', 0, 0)
  // Theirs. Use it, by all means.
  put('west', 'couch', 1, 0, 0, true)
  put('west', 'bigbed', 5, 1, 0, true)
  put('west', 'lamp', 7, 0, 0, true)
  put('west', 'cactus', 0, 0, 0, true)
  put('west', 'table', 3, 0, 0, true)
  put('west', 'rug', 3, 3, 0, true)
  put('west', 'cabinet', 0, 3, 1, true)
  put('east', 'bed', 0, 1, 0, true)
  put('east', 'cabinet', 2, 0, 0, true)
  put('east', 'lamp', 7, 0, 0, true)
  put('east', 'armchair', 6, 2, 3, true)
  put('east', 'chair', 4, 0, 0, true)
  put('east', 'rug', 3, 2, 0, true)
  put('east', 'cactus', 7, 5, 0, true)

  // Its own dice, so a land that grows a new rock does not move anybody's first orchard.
  const dice: Dice = { rng: (seed ^ 0x9e3779b9) >>> 0 }
  const spot = (): [number, number] => [WOODS + 1 + upTo(dice, land.wide - WOODS * 2 - 2), WOODS + 1 + upTo(dice, SHORE - WOODS - 2)]
  for (let tries = 0, trees = 0; tries < 600 && trees < 16; tries += 1) {
    const [x, z] = spot()
    if (!clear(land, x, z, 1) || village.plants.some((plant) => Math.abs(plant.x - x) < 3 && Math.abs(plant.z - z) < 3)) continue
    const sort = pick(dice, WILD_TREES)
    village.plants.push({ id: village.next++, item: `tree:${sort}`, x, z, age: TREE_GROWN * 2, fruit: treeOf(sort)?.fruit ? FRUIT_MOST : 0, wait: 0 })
    trees += 1
  }
  for (let tries = 0, flowers = 0; tries < 600 && flowers < 22; tries += 1) {
    const [x, z] = spot()
    if (!clear(land, x, z, 0) || !freeAt(village, 'village', x, z)) continue
    village.plants.push({ id: village.next++, item: `seed:${pick(dice, FLOWERS).id}`, x, z, age: FLOWER_GROWN * 2, fruit: 0, wait: 0 })
    flowers += 1
  }
  return village
}
