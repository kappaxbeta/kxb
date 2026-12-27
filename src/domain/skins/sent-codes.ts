import 'server-only'
import type { SentCode } from '@/domain/skins/application'
import type { Client } from '@/es/store'

/**
 * The codes somebody has made to give away: loose bucks and wrapped skins.
 *
 * Apart from `shopFor` because that one also runs for every lounge and room,
 * and only the shop draws this.
 *
 * `gift` and `promo` are the two ways a person ends up holding a code. A
 * `backoffice` row is an operator's and belongs to the log in /ovaloffice.
 * A code you typed back in yourself is a buck in your wallet again, so rows
 * you own are left out.
 */
export async function sentCodes(supabase: Client, userId: string): Promise<SentCode[]> {
  const [bucks, presents] = await Promise.all([
    supabase
      .from('skin_vouchers')
      .select('id, code, owner_id')
      .eq('created_by', userId)
      .in('source', ['gift', 'promo'])
      .or(`owner_id.is.null,owner_id.neq.${userId}`)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('skin_gifts')
      .select('id, code, claimed_at, skins(name)')
      .eq('bought_by', userId)
      .order('created_at', { ascending: false })
      .limit(50),
  ])

  const all: SentCode[] = [
    ...(bucks.data ?? []).map((row) => ({
      id: row.id,
      code: row.code,
      what: '1 buck',
      used: row.owner_id !== null,
    })),
    ...(presents.data ?? []).map((row) => ({
      id: row.id,
      code: row.code,
      what: row.skins?.name ?? 'a skin',
      used: row.claimed_at !== null,
    })),
  ]

  // The ones still worth sending first; the sort is stable, so newest leads.
  return all.sort((a, b) => Number(a.used) - Number(b.used))
}
