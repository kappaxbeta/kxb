/**
 * Everything that can be in a pocket, and what it is once it is put down.
 *
 * One table, read by three parties that must agree: the rules (may this stand
 * here, can it be sat on), the stall (what does it cost) and the picture (which
 * model). A chair whose price lived in the shop and whose seat lived in the
 * rules would be two chairs within the month.
 *
 * Ids carry their kind in front - `seed:tulip`, `tree:apple`, `fruit:apple`,
 * `thing:bench` - so a pocket is a string and a number and nothing else.
 */
export type ItemId = string

/** How long things take, in seconds of village time. */
export const FLOWER_GROWN = 60
export const TREE_GROWN = 240
export const FRUIT_EVERY = 150
export const FRUIT_MOST = 3

export interface Flower {
  id: string
  name: string
  /** Petals, heart. */
  paint: readonly [string, string]
  shape: 'tulip' | 'daisy' | 'tall'
  price: number
}

export const FLOWERS: readonly Flower[] = [
  { id: 'tulip', name: 'Red tulip', paint: ['#f0483e', '#ffd166'], shape: 'tulip', price: 12 },
  { id: 'butter', name: 'Butter tulip', paint: ['#ffd23f', '#fff3b0'], shape: 'tulip', price: 12 },
  { id: 'daisy', name: 'Daisy', paint: ['#ffffff', '#ffc531'], shape: 'daisy', price: 10 },
  { id: 'cosmos', name: 'Cosmos', paint: ['#ff8fc7', '#ffe45e'], shape: 'daisy', price: 14 },
  { id: 'violet', name: 'Violet', paint: ['#8f6bf2', '#ffe9a8'], shape: 'daisy', price: 14 },
  { id: 'sunny', name: 'Sunflower', paint: ['#ffb703', '#6b3d14'], shape: 'tall', price: 20 },
]

export interface Tree {
  id: string
  name: string
  /** Its model in the forest kit, and which of the kit's colourways. */
  model: string
  colour: number
  /** What it carries, as a model in the resources kit. Absent on a tree that is only pretty. */
  fruit?: { name: string; model: string; worth: number }
  price: number
}

export const TREES: readonly Tree[] = [
  { id: 'apple', name: 'Apple tree', model: 'Tree_3_A', colour: 1, fruit: { name: 'Apple', model: 'Food_Apple_Red', worth: 14 }, price: 60 },
  { id: 'pear', name: 'Pear tree', model: 'Tree_1_A', colour: 3, fruit: { name: 'Pear', model: 'Food_Apple_Green', worth: 16 }, price: 70 },
  { id: 'orange', name: 'Orange tree', model: 'Tree_3_B', colour: 2, fruit: { name: 'Orange', model: 'Food_Berry_Orange', worth: 20 }, price: 90 },
  { id: 'plum', name: 'Plum tree', model: 'Tree_7_A', colour: 4, fruit: { name: 'Plum', model: 'Food_Berry_Blue', worth: 24 }, price: 110 },
  { id: 'blossom', name: 'Blossom tree', model: 'Tree_3_A', colour: 8, price: 80 },
  { id: 'maple', name: 'Maple', model: 'Tree_1_B', colour: 7, price: 80 },
  { id: 'pine', name: 'Pine', model: 'Tree_4_A', colour: 1, price: 40 },
]

export type Use = 'seat' | 'bed' | 'lamp' | 'none'

export interface Furnishing {
  id: string
  name: string
  /** Kit folder under `/xp/packs`, and the file in it. */
  pack: string
  model: string
  /** From the model's own units to tiles. */
  scale: number
  /** Tiles it takes, facing south. Turned with it. */
  wide: number
  deep: number
  use: Use
  /** Can be walked over: a rug, stepping stones. */
  flat?: boolean
  /** How high whoever is on it sits or lies, in tiles. */
  high?: number
  /** Quarter turns that make the model face south, for kits that disagree about the front. */
  spin?: number
  price: number
}

export const FURNISHINGS: readonly Furnishing[] = [
  { id: 'bench', name: 'Bench', pack: 'halloween', model: 'bench', scale: 0.5, wide: 1, deep: 1, use: 'seat', high: 0.02, price: 60 },
  { id: 'stool', name: 'Stool', pack: 'furniture', model: 'chair_stool', scale: 0.5, wide: 1, deep: 1, use: 'seat', high: 0.02, price: 40 },
  { id: 'chair', name: 'Chair', pack: 'furniture', model: 'chair_A', scale: 0.5, wide: 1, deep: 1, use: 'seat', high: 0.02, price: 70 },
  { id: 'armchair', name: 'Armchair', pack: 'furniture', model: 'armchair_pillows', scale: 0.5, wide: 1, deep: 1, use: 'seat', high: 0.02, price: 150 },
  { id: 'couch', name: 'Couch', pack: 'furniture', model: 'couch_pillows', scale: 0.5, wide: 2, deep: 1, use: 'seat', high: 0.02, price: 220 },
  { id: 'hay', name: 'Hay bale', pack: 'halloween', model: 'haybale', scale: 0.42, wide: 1, deep: 1, use: 'seat', high: 0.18, price: 35 },
  { id: 'bed', name: 'Bed', pack: 'furniture', model: 'bed_single_A', scale: 0.5, wide: 1, deep: 2, use: 'bed', high: 0.33, price: 240 },
  { id: 'bigbed', name: 'Big bed', pack: 'furniture', model: 'bed_double_A', scale: 0.5, wide: 2, deep: 2, use: 'bed', high: 0.33, price: 380 },
  { id: 'blanket', name: 'Picnic blanket', pack: 'furniture', model: 'rug_rectangle_stripes_A', scale: 0.6, wide: 2, deep: 1, use: 'bed', flat: true, high: 0.04, price: 80 },
  { id: 'rug', name: 'Rug', pack: 'furniture', model: 'rug_oval_A', scale: 0.6, wide: 2, deep: 1, use: 'none', flat: true, price: 70 },
  { id: 'table', name: 'Table', pack: 'furniture', model: 'table_medium', scale: 0.45, wide: 1, deep: 1, use: 'none', price: 90 },
  { id: 'cabinet', name: 'Cabinet', pack: 'furniture', model: 'cabinet_medium_decorated', scale: 0.48, wide: 1, deep: 1, use: 'none', price: 140 },
  { id: 'lamp', name: 'Standing lamp', pack: 'furniture', model: 'lamp_standing', scale: 0.5, wide: 1, deep: 1, use: 'lamp', high: 1.05, price: 110 },
  { id: 'lantern', name: 'Lantern', pack: 'halloween', model: 'lantern_standing', scale: 0.6, wide: 1, deep: 1, use: 'lamp', high: 0.3, price: 60 },
  { id: 'streetlamp', name: 'Street lamp', pack: 'holiday', model: 'lantern', scale: 0.5, wide: 1, deep: 1, use: 'lamp', high: 1.6, price: 160 },
  { id: 'fence', name: 'Fence', pack: 'medieval/buildings', model: 'fence_wood_straight', scale: 0.86, wide: 1, deep: 1, use: 'none', spin: 1, price: 15 },
  { id: 'stones', name: 'Stepping stones', pack: 'halloween', model: 'path_A', scale: 0.5, wide: 1, deep: 1, use: 'none', flat: true, price: 10 },
  { id: 'pumpkin', name: 'Pumpkin', pack: 'halloween', model: 'pumpkin_orange', scale: 0.5, wide: 1, deep: 1, use: 'none', price: 30 },
  { id: 'barrel', name: 'Barrel', pack: 'medieval/decoration', model: 'barrel', scale: 3, wide: 1, deep: 1, use: 'none', price: 35 },
  { id: 'cactus', name: 'Potted cactus', pack: 'furniture', model: 'cactus_medium_A', scale: 0.6, wide: 1, deep: 1, use: 'none', price: 50 },
  { id: 'sign', name: 'Signpost', pack: 'halloween', model: 'sign_left', scale: 0.5, wide: 1, deep: 1, use: 'none', price: 40 },
  { id: 'scarecrow', name: 'Scarecrow', pack: 'halloween', model: 'scarecrow', scale: 0.5, wide: 1, deep: 1, use: 'none', price: 130 },
  { id: 'snowman', name: 'Snowman', pack: 'holiday', model: 'snowman_A', scale: 0.5, wide: 1, deep: 1, use: 'none', price: 120 },
  { id: 'present', name: 'Present', pack: 'holiday', model: 'present_A_red', scale: 0.7, wide: 1, deep: 1, use: 'none', price: 45 },
]

export interface Item {
  id: ItemId
  name: string
  kind: 'seed' | 'tree' | 'fruit' | 'thing'
  /** What the stall asks, or 0 for what it does not sell. */
  price: number
  /** What the stall gives. */
  worth: number
  /** A picture for a pocket: a thumbnail the site already has, or a flower drawn in its two colours. */
  icon: { thumb: string } | { flower: Flower }
}

const half = (price: number) => Math.max(1, Math.floor(price / 2))

const ITEMS = new Map<ItemId, Item>()
for (const flower of FLOWERS) ITEMS.set(`seed:${flower.id}`, { id: `seed:${flower.id}`, name: flower.name, kind: 'seed', price: flower.price, worth: half(flower.price), icon: { flower } })
for (const tree of TREES) {
  ITEMS.set(`tree:${tree.id}`, { id: `tree:${tree.id}`, name: `${tree.name} sapling`.replace('tree sapling', 'sapling'), kind: 'tree', price: tree.price, worth: half(tree.price), icon: { thumb: `forest-color${tree.colour}/${tree.model}_Color${tree.colour}` } })
  if (tree.fruit) ITEMS.set(`fruit:${tree.id}`, { id: `fruit:${tree.id}`, name: tree.fruit.name, kind: 'fruit', price: 0, worth: tree.fruit.worth, icon: { thumb: `resources/${tree.fruit.model}` } })
}
for (const thing of FURNISHINGS) ITEMS.set(`thing:${thing.id}`, { id: `thing:${thing.id}`, name: thing.name, kind: 'thing', price: thing.price, worth: half(thing.price), icon: { thumb: `${thing.pack.replace('/', '-')}/${thing.model}` } })

export const itemOf = (id: ItemId): Item | undefined => ITEMS.get(id)
export const flowerOf = (id: string): Flower | undefined => FLOWERS.find((one) => one.id === id)
export const treeOf = (id: string): Tree | undefined => TREES.find((one) => one.id === id)
export const furnishingOf = (id: string): Furnishing | undefined => FURNISHINGS.find((one) => one.id === id)
/** The part after the colon: which flower, which tree, which chair. */
export const sortOf = (id: ItemId): string => id.slice(id.indexOf(':') + 1)

/** What the stall has out, in the order it is laid on the counter. */
export const STOCK: readonly ItemId[] = [...FLOWERS.map((one) => `seed:${one.id}`), ...TREES.map((one) => `tree:${one.id}`), ...FURNISHINGS.map((one) => `thing:${one.id}`)]
