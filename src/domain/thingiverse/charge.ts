import 'server-only'

import { homesteadDecider } from '@/domain/homestead/aggregate'
import { homesteadProjection } from '@/domain/homestead/projection'
import { homesteadStreamId } from '@/domain/homestead/streams'
import type { BlueprintSpec } from '@/domain/thingiverse/blueprint'
import { findBlueprint } from '@/domain/thingiverse/queries'
import { executeCommand } from '@/es/command'
import { ConcurrencyError, DomainError } from '@/es/errors'
import { runProjection } from '@/es/projection'
import { type TenantContext, writeBlockedReason } from '@/lib/tenant'

export type ShopResult = { ok: true; spent: number } | { ok: false; error: string }

/**
 * Read the blueprint, work out what it costs, and take it off the till.
 *
 * Lifted out of `shop.ts` when the phone learned to summon: that file is
 * `'use server'` and resolves its context from a cookie, and the phone holds a
 * bearer token instead. This half takes a resolved context, so both doors
 * charge with one copy - and it must stay out of a `'use server'` file, because
 * `price` as an endpoint's argument would be somebody naming their own price.
 *
 * The blueprint is loaded with the *caller's* own visibility rules, which is
 * the same read the shelf does - so a price on somebody's private blueprint is
 * unreachable rather than merely unpriced, and there is no way to probe what a
 * blueprint you cannot see is worth.
 */
export async function chargeFor(
  context: TenantContext,
  blueprintId: string,
  price: (spec: BlueprintSpec) => { on: 'thing' | 'item'; cost: number },
): Promise<ShopResult> {
  const blocked = writeBlockedReason(context)
  if (blocked) return { ok: false, error: blocked }

  const { supabase, tenant, user } = context

  const blueprint = await findBlueprint(supabase, tenant.id, user.id, blueprintId)
  if (!blueprint) return { ok: false, error: 'That is not on the shelf' }

  const { on, cost } = price(blueprint.spec)
  // Free is the overwhelmingly common case and costs nothing to answer: no
  // command, no round trip through the decider, no row in the log.
  if (cost === 0) return { ok: true, spent: 0 }

  const what = on === 'thing' ? blueprint.name : `${blueprint.name} (${on})`

  try {
    await executeCommand({
      supabase,
      decider: homesteadDecider,
      tenantId: tenant.id,
      // The caller's own purse, derived from the session - see
      // `homesteadStreamId`. There is no argument anybody can pass to spend
      // somebody else's coins.
      streamId: homesteadStreamId(tenant.id, user.id),
      command: { type: 'SpendCoins', on, what, cost },
      metadata: { actorId: user.id },
    })
  } catch (error) {
    if (error instanceof DomainError) return { ok: false, error: error.message }
    if (error instanceof ConcurrencyError) {
      return { ok: false, error: 'Your till was busy. Try again.' }
    }
    throw error
  }

  await runProjection(supabase, homesteadProjection, tenant.id)
  return { ok: true, spent: cost }
}
