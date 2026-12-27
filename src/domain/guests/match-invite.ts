import 'server-only'
import { z } from 'zod'
import { battleDestination, guestLinkUrl, linkExpiry } from '@/domain/guests/application'
import type { MintResult } from '@/domain/guests/hosting'
import { insertGuestLink } from '@/domain/guests/mint'
import { findBattle } from '@/domain/battle/queries'
import { env } from '@/lib/env'
import { createAdminClient } from '@/lib/supabase/admin'
import { battleOpen, type TenantContext } from '@/lib/tenant'

/**
 * An invitation into one match, which any player may hand out.
 *
 * ---------------------------------------------------------------------------
 * Why this is not `createGuestLink`
 * ---------------------------------------------------------------------------
 * A guest link is an owner's or an admin's act, because an ordinary one opens
 * the whole space to a stranger for a week. Asked for as "let the others make
 * a QR code too": two friends on a sofa want to play football, and neither of
 * them runs the space.
 *
 * So this is a narrower door, and every limit is what makes it safe for a
 * member to open:
 *
 * - **It lets out into this match and nowhere else.** The destination is
 *   fixed to `battleDestination`, never taken from the caller.
 * - **Only a match that is still on.** An ended or called-off match is not
 *   something to invite anybody into.
 * - **A day, not a week.** It is for tonight's game.
 * - **Taken back with the match.** `revokeLinksForBattle` finds links by that
 *   same destination and kills them, and the guests they let in, when the last
 *   player leaves - so a member's invite cannot outlive the game it was for.
 *
 * The row records who made it (`created_by`), and an owner sees and can revoke
 * it in the Visitors list like any other link.
 *
 * ---------------------------------------------------------------------------
 * The same link as the web's
 * ---------------------------------------------------------------------------
 * The answer is an ordinary guest link (`/g/<token>`) and its six-character
 * code. A phone's own camera opens it in the browser, the app's scanner opens
 * it in the app, and the code works at `/join` - one door, three ways in.
 */

/** How long a match invite stays open, in days. See the note above. */
const MATCH_INVITE_DAYS = 1

const idSchema = z.string().uuid()

export async function inviteToMatchFor(
  context: TenantContext,
  battleId: string,
): Promise<MintResult> {
  if (!idSchema.safeParse(battleId).success) return { ok: false, error: 'Invalid match' }

  // Members only: a guest handing out guest links would be a door that
  // copies itself. Both doors resolve the context without `guests`, which
  // refuses them before this runs - and this says so again, because a door
  // added later might not.
  if (context.tenant.role === 'guest') return { ok: false, error: 'Only a member can invite people.' }
  if (!battleOpen(context)) return { ok: false, error: 'This space has no battles.' }

  const battle = await findBattle(context.supabase, battleId)
  if (!battle || battle.tenantId !== context.tenant.id) {
    return { ok: false, error: 'That match is not in this space.' }
  }
  if (battle.status !== 'open' && battle.status !== 'live') {
    return { ok: false, error: 'That match is over.' }
  }

  const minted = await insertGuestLink(createAdminClient(), {
    tenant_id: context.tenant.id,
    label: battle.name,
    max_uses: null,
    requires_knock: false,
    destination: battleDestination(context.tenant.slug, battle.id),
    expires_at: linkExpiry(MATCH_INVITE_DAYS),
    created_by: context.user.id,
  })
  if (!minted.ok) return minted

  return { ok: true, url: guestLinkUrl(env.appUrl(), minted.token), code: minted.code }
}
