/**
 * What an empire owns. One purse for all its planets: hauling planks between
 * moons is a job nobody asked for.
 *
 * Four things to build with, and four on the way to a plate or a glass: grain
 * is milled into flour and cooked into meals, or brewed into beer.
 */
export const GOODS = ['gold', 'wood', 'stone', 'metal', 'grain', 'flour', 'meals', 'beer'] as const
export type Good = (typeof GOODS)[number]
export type Goods = Record<Good, number>
export type Price = Partial<Goods>

export const isFood = (good: Good): boolean => good === 'grain' || good === 'flour' || good === 'meals' || good === 'beer'

export const purse = (some: Price = {}): Goods => ({ gold: 0, wood: 0, stone: 0, metal: 0, grain: 0, flour: 0, meals: 0, beer: 0, ...some })

export const affords = (has: Goods, price: Price): boolean => GOODS.every((good) => has[good] + 1e-9 >= (price[good] ?? 0))

/** The first thing there is too little of, for a sentence that says so. */
export const lacking = (has: Goods, price: Price): Good | null => GOODS.find((good) => has[good] + 1e-9 < (price[good] ?? 0)) ?? null

export function pay(has: Goods, price: Price): void {
  for (const good of GOODS) has[good] = Math.max(0, has[good] - (price[good] ?? 0))
}

/** Gold is never too much. Everything else needs a roof over it. */
export function gain(has: Goods, good: Good, amount: number, room: number): void {
  has[good] = good === 'gold' ? has.gold + amount : Math.max(has[good], Math.min(room, has[good] + amount))
}

export function times(price: Price, by: number): Price {
  const out: Price = {}
  for (const good of GOODS) if (price[good]) out[good] = Math.round(price[good] * by)
  return out
}
