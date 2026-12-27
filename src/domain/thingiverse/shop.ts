'use server'

import { z } from 'zod'

import { priceOfSlot } from '@/domain/thingiverse/blueprint'
import { MAX_SOCKET_NAME } from '@/domain/thingiverse/blueprint'
import { chargeFor, type ShopResult } from '@/domain/thingiverse/charge'
import { requireTenant } from '@/lib/tenant'

/**
 * Paying for something in a room, out of the café's till.
 *
 * ---------------------------------------------------------------------------
 * Why this is not in `homestead/actions.ts`
 * ---------------------------------------------------------------------------
 * Because of what a `'use server'` file *is*: every export is an endpoint the
 * browser can call with whatever arguments it likes. A `spendCoins(slug, cost)`
 * sitting beside `buyGround` would be exactly the door `BuyGround`'s comment
 * spends a paragraph closing - somebody names their own price, and the guard
 * that this aggregate prices from its own state is gone for good.
 *
 * So the *cost is never a parameter*. These take an id and a socket name, read
 * the stored blueprint, and compute the price server-side. What crosses the
 * wire is "I took from this socket of that thing", which is a fact about the
 * world rather than a number about money.
 *
 * ---------------------------------------------------------------------------
 * What this does and does not enforce
 * ---------------------------------------------------------------------------
 * It keeps the **purse** honest: coins cannot be conjured, a cost is bounded and
 * has to be affordable, and every deduction is a row somebody can read back.
 *
 * It does *not* gate the item. Taking something off a table is a broadcast
 * claim settled between the clients in the room (see `@/domain/thingiverse/live`),
 * and no server call stands between reaching and having - which means a
 * modified client could pocket a patty without paying for one.
 *
 * That is the same position `_sim/combat.ts` takes about health, in as many
 * words: this is a private team room, not a competitive ladder. The cost of
 * closing it is a server round trip on every pickup, which would turn a kitchen
 * into a queue. What is worth protecting is the balance - because that number
 * is shared, persistent and shows up in somebody else's café - and the balance
 * is protected.
 */

const takeSchema = z.object({
  blueprintId: z.uuid(),
  socket: z.string().min(1).max(MAX_SOCKET_NAME),
})

/** What taking from this socket costs, charged. */
export async function payToTake(slug: string, input: unknown): Promise<ShopResult> {
  const parsed = takeSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'That is not a place to take from' }
  const { blueprintId, socket } = parsed.data
  return charge(slug, blueprintId, (spec) => ({
    on: 'item',
    cost: priceOfSlot(spec, socket),
  }))
}

/**
 * The cookie's half. The charging itself is `chargeFor`, which summoning calls
 * too - from `summonThingFor`, on either door.
 */
async function charge(
  slug: string,
  blueprintId: string,
  price: Parameters<typeof chargeFor>[2],
): Promise<ShopResult> {
  return chargeFor(await requireTenant(slug), blueprintId, price)
}
