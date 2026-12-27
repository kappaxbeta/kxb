import 'server-only'
import { type Limit, maxLimit, UNLIMITED } from '@/domain/billing/limits'
import { freeSpaceLimit } from '@/domain/billing/quota'
import { type NextSpace, priceNextSpace, type SpaceSale } from '@/domain/billing/space-price'
import { resolveFeatures } from '@/domain/flags/queries'
import { walletCount } from '@/domain/skins/wallet'
import type { Client } from '@/es/store'

/**
 * What an extra space costs today, as /ovaloffice/pricing has it.
 *
 * An unreadable row answers "not for sale". Guessing a price would show
 * somebody a number `buy_space` then refuses.
 */
export async function readSpaceSale(supabase: Client): Promise<SpaceSale> {
  const { data } = await supabase.from('space_sales').select('on_sale, bucks').maybeSingle()
  return data ? { onSale: data.on_sale, bucks: data.bucks } : { onSale: false, bucks: 0 }
}

/**
 * What the next space costs this account.
 *
 * The one answer, asked by the form that prints a price and by `makeSpace`,
 * which charges it - two copies of this arithmetic have disagreed here before.
 */
export async function readNextSpace(supabase: Client, userId: string): Promise<NextSpace> {
  // With billing off nothing is charged for, and nothing is counted either.
  const { billing } = await resolveFeatures(supabase)
  if (!billing) return { kind: 'free' }

  const [spaces, comped, free, sale, held] = await Promise.all([
    countSpaces(supabase, userId),
    readComped(supabase, userId),
    freeSpaceLimit(supabase),
    readSpaceSale(supabase),
    walletCount(supabase, userId),
  ])

  return priceNextSpace({ ...spaces, comped, free, sale, held })
}

async function countSpaces(
  supabase: Client,
  userId: string,
): Promise<{ owned: number; bought: number }> {
  const [memberships, bucks] = await Promise.all([
    supabase.from('tenant_members').select('tenant_id').eq('user_id', userId).eq('role', 'owner'),
    supabase
      .from('skin_vouchers')
      .select('spent_on_space')
      .eq('owner_id', userId)
      .not('spent_on_space', 'is', null),
  ])

  // Thrown rather than counted as none: a failed read must not hand out spaces.
  if (memberships.error) {
    throw new Error(`Failed to count your spaces: ${memberships.error.message}`)
  }

  const bought = new Set((bucks.data ?? []).map((row) => row.spent_on_space))
  const owned = memberships.data ?? []

  return {
    owned: owned.length,
    bought: owned.filter((row) => bought.has(row.tenant_id)).length,
  }
}

/**
 * Spaces an operator gave this account at /ovaloffice/promos.
 *
 * Only `source = 'grant'`, which is a person deciding. A code somebody redeemed
 * for themselves was a month of a plan, and there are no plans. `granted_spaces`
 * NULL is "all of them".
 */
async function readComped(supabase: Client, userId: string): Promise<Limit> {
  const { data } = await supabase
    .from('promo_redemptions')
    .select('granted_spaces')
    .eq('user_id', userId)
    .eq('source', 'grant')
    // NULL is a grant with no end, which `gt` alone would drop.
    .or(`granted_until.is.null,granted_until.gt.${new Date().toISOString()}`)

  return (data ?? []).reduce<Limit>(
    (most, row) => maxLimit(most, row.granted_spaces ?? UNLIMITED),
    0,
  )
}
