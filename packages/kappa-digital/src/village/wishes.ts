import { t } from '../german'
import { cropOf, give, have, nameOf } from './items'
import { PLANTS } from './plants'
import { dice } from './random'
import type { Item, Village, Who } from './state'
import { THINGS } from './things'

/** What a neighbour would like next. It follows from who they are and how many they have had. */
export type Wish = { bits: number; gift?: Item } & ({ bring: Item; count: number } | { see: string } | { sculpture: number })

const ORDER: Who[] = ['dragon', 'turtle', 'butterfly', 'cowgirl']

export function wishOf(village: Village, who: Who): Wish {
  const had = village.granted[who] ?? 0
  const roll = dice(village.seed ^ (ORDER.indexOf(who) * 7919 + had * 104729 + 17))
  roll()
  const some = <T,>(list: readonly T[]): T => list[Math.floor(roll() * list.length)]
  const kinds = Object.keys(PLANTS).filter((kind) => PLANTS[kind].needs <= village.peak)
  // Every third is about the look of the place rather than something out of a pocket.
  if (had % 3 === 2) {
    if (roll() < 0.4) return { sculpture: 3 + Math.min(9, had), bits: 90, gift: 'thing:column' }
    const kind = some(Object.keys(THINGS).filter((one) => THINGS[one].needs <= village.peak && THINGS[one].price <= 120))
    return { see: kind, bits: Math.round(THINGS[kind].price * 1.6) }
  }
  const kind = some(kinds)
  const count = PLANTS[kind].tree ? 3 : 1 + Math.floor(roll() * 3)
  const gift = had % 2 === 1 ? (`thing:${some(['chair', 'lamp', 'fern', 'towel', 'rug', 'table', 'ruin'])}` as Item) : undefined
  return { bring: cropOf(kind), count, bits: Math.round(PLANTS[kind].worth * count * 1.8) + 15, gift }
}

export function granted(village: Village, wish: Wish): boolean {
  if ('bring' in wish) return have(village, wish.bring) >= wish.count
  if ('see' in wish) return village.things.some((one) => one.place === 'out' && one.kind === wish.see)
  return village.shapes.filter((one) => one.place === 'out').length >= wish.sculpture
}
export function grant(village: Village, who: Who): Wish | null {
  const wish = wishOf(village, who)
  if (!granted(village, wish)) return null
  if ('bring' in wish) give(village, wish.bring, -wish.count)
  if (wish.gift) give(village, wish.gift)
  village.bits += wish.bits
  village.granted[who] = (village.granted[who] ?? 0) + 1
  return wish
}

export function wishText(wish: Wish): string {
  if ('bring' in wish) return `${wish.count} × ${nameOf(wish.bring)}`
  return 'see' in wish ? t('{thing}, standing outside', { thing: t.any(THINGS[wish.see].name) }) : t('{n} shapes built outside', { n: wish.sculpture })
}
