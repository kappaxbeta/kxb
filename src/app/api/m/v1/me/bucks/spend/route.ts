import { NextResponse } from 'next/server'
import { spendBucksSchema, type SpendBucksResult } from '@kxb/api'
import { resolveFeatures } from '@/domain/flags/queries'
import { walletCount } from '@/domain/skins/wallet'
import { apiError, requireBearerUser } from '@/lib/mobile/auth'

/**
 * Spend bucks on a skin, from the phone.
 *
 * The same database function the web shop's `spendVouchersOnSkin` calls, with
 * the same answers turned into statuses. The price is read by that function
 * from the `skins` row - the phone names a skin and nothing else.
 *
 * `p_user_id` is always the bearer's own id. The function trusts the id it is
 * given, so this route must never take one from the body.
 */
export async function POST(request: Request) {
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }

  const parsed = spendBucksSchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'That is not a skin.')

  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  const { user, supabase } = auth

  const features = await resolveFeatures(supabase, null)
  if (!features.skin_shop) return apiError('blocked', 403, 'The skin shop is not open.')

  const { data, error } = await supabase.rpc('spend_skin_vouchers', {
    p_skin_id: parsed.data.skin,
    p_user_id: user.id,
  })
  if (error) return apiError('blocked', 503, 'That did not work. Try again.')

  switch (data) {
    case 'ok':
    case 'owned': {
      const result: SpendBucksResult = { spent: data === 'ok', bucks: await walletCount(supabase, user.id) }
      return NextResponse.json(result, { headers: { 'cache-control': 'no-store' } })
    }
    case 'short':
      return apiError('blocked', 403, 'Not enough bucks.')
    case 'inactive':
      return apiError('blocked', 403, 'That skin is no longer for sale.')
    default:
      return apiError('blocked', 403, 'That skin is not on the shelf.')
  }
}
