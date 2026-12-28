import { t } from '../german'
import { have, PLANTS, ripe, sortOf, worthOf, type Item, type Village } from '../village'

/** What the vendor would give for everything picked so far. */
export const harvest = (village: Village): number =>
  (Object.keys(village.pockets) as Item[]).filter((item) => ['fruit', 'flower'].includes(sortOf(item))).reduce((sum, item) => sum + have(village, item) * worthOf(item), 0)

/** Where the next bits come from, for whoever asks: the one step that is next, not all of them. */
export function moneyTip(village: Village, now: number): string {
  const carried = harvest(village)
  if (carried > 0) return t('You carry {n} bits of fruit and flowers. Sell them at the vendor, the pink machine on the square.', { n: carried })
  if (village.plants.some((one) => PLANTS[one.kind].tree && ripe(one, now))) return t('Stand by a tree with fruit on it and shake it. The vendor on the square pays bits for fruit.')
  return t('Nothing is ripe just now. Trees fruit again in two minutes, neighbours pay for wishes, and so does winning a card fight.')
}
