/** What can be built. Every number a tower has is in this table. */
export type TowerKind = 'palm' | 'slush' | 'boombox' | 'crt' | 'bust'

export type TowerRule = {
  name: string
  does: string
  cost: number
  /** What the second and third level cost on top. */
  more: [number, number]
  reach: number
  /** Per hit, by level. */
  hurt: [number, number, number]
  /** Seconds between hits. */
  every: number
  air: boolean
  /** Ignores armour. */
  pierce?: boolean
  /** Hits everybody in reach at once. */
  round?: boolean
  /** Jumps to this many more, by level. */
  jumps?: [number, number, number]
  /** Everybody in reach walks this much slower, by level. */
  slows?: [number, number, number]
}

export const TOWERS: Record<TowerKind, TowerRule> = {
  palm: { name: 'PALM', does: 'Coconuts, quickly. Hits flyers.', cost: 40, more: [45, 85], reach: 2.5, hurt: [10, 21, 43], every: 0.5, air: true },
  slush: { name: 'SLUSH', does: 'Everybody near it slows down.', cost: 55, more: [50, 80], reach: 2.1, hurt: [2, 5, 10], every: 0.5, air: true, round: true, slows: [0.28, 0.38, 0.48] },
  boombox: { name: 'BOOMBOX', does: 'Hits everybody near it. Not flyers.', cost: 70, more: [70, 125], reach: 2.1, hurt: [15, 32, 66], every: 1.1, air: false, round: true },
  crt: { name: 'TELLY', does: 'Static that jumps to the next one.', cost: 90, more: [90, 150], reach: 2.6, hurt: [21, 41, 76], every: 1, air: true, jumps: [2, 3, 5] },
  bust: { name: 'BUST', does: 'Laser eyes. Far, slow, through armour.', cost: 120, more: [120, 210], reach: 4.1, hurt: [64, 135, 280], every: 2.4, air: true, pierce: true },
}
export const TOWER_KINDS = Object.keys(TOWERS) as TowerKind[]

/** Each level sees a little further, and a glowing tile further still. */
export const reachOf = (kind: TowerKind, level: number, glow: boolean): number => (TOWERS[kind].reach + (level - 1) * 0.25) * (glow ? 1.25 : 1)
export const upgradeCost = (kind: TowerKind, level: number): number | null => (level >= 3 ? null : TOWERS[kind].more[level - 1])
export const paidFor = (kind: TowerKind, level: number): number => TOWERS[kind].cost + TOWERS[kind].more.slice(0, level - 1).reduce((sum, one) => sum + one, 0)
export const refundOf = (kind: TowerKind, level: number): number => Math.floor(paidFor(kind, level) * 0.7)
