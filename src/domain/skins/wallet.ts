import 'server-only'
import type { Client } from '@/es/store'

/**
 * Unspent bucks in somebody's wallet, counted the way the web wallet counts
 * them: a buck is a `skin_vouchers` row with an owner and no `spent_at`.
 *
 * Read through the caller's own client, so RLS is what decides it is theirs.
 */
export async function walletCount(supabase: Client, userId: string): Promise<number> {
  const { count } = await supabase
    .from('skin_vouchers')
    .select('id', { count: 'exact', head: true })
    .eq('owner_id', userId)
    .is('spent_at', null)
  return count ?? 0
}
