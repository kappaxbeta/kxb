import 'server-only'
import { mintGuestToken, mintJoinCode } from '@/domain/guests/application'
import type { createAdminClient } from '@/lib/supabase/admin'
import type { Database } from '@/lib/supabase/types'

/**
 * Writing one guest link row: a fresh token, a fresh spoken code, and the
 * retry that a six-character code needs.
 *
 * Lifted out of `createGuestLink` when a second way to mint one arrived - the
 * match invite any player may hand out (`match-invite.ts`). Both must write
 * exactly the same kind of row, or a code from one would not open the door the
 * other one built, so the loop lives here once.
 *
 * Not `'use server'`: this is the machinery the two actions share, and it does
 * no checking of its own. Whoever calls it has already decided the caller may
 * mint *this* link - which is why it takes a finished row rather than a slug.
 */

type Admin = ReturnType<typeof createAdminClient>
type Row = Omit<Database['public']['Tables']['guest_links']['Insert'], 'token' | 'code'>

export type Minted = { ok: true; token: string; code: string } | { ok: false; error: string }

export async function insertGuestLink(admin: Admin, row: Row): Promise<Minted> {
  const token = mintGuestToken()

  /*
   * Six characters is a small enough space that two live links can collide, so
   * this retries on the unique index rather than checking for a free code
   * first. Checking first is a race; the index is the thing that actually
   * decides. Three attempts, because a third collision means the generator is
   * broken rather than the caller unlucky - and the loop re-mints only the
   * code, so a token collision (32 random bytes) exhausts the attempts and
   * surfaces as an error instead of spinning.
   */
  let code = mintJoinCode()
  let error: { message: string; code: string } | null = null

  for (let attempt = 0; attempt < 3; attempt++) {
    const result = await admin.from('guest_links').insert({ ...row, token, code })
    error = result.error
    if (!error) break
    // 23505 is unique_violation.
    if (error.code !== '23505') break
    code = mintJoinCode()
  }

  if (error) return { ok: false, error: `Could not create the link: ${error.message}` }
  return { ok: true, token, code }
}
