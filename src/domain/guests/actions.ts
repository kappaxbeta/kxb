'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { linkProblem, normaliseJoinCode } from '@/domain/guests/application'
import { recordBackofficeAction } from '@/domain/backoffice/audit'
import {
  admitGuestFor,
  banGuestFor,
  type BanView,
  createGuestLinkFor,
  type GuestResult,
  liftBanFor,
  listBansFor,
  type MintResult,
  refuseGuestFor,
  removeGuestFor,
  revokeGuestLinkFor,
} from '@/domain/guests/hosting'
import { inviteToMatchFor } from '@/domain/guests/match-invite'
import { guestsAdmittedBy, reapOrphanedGuests } from '@/domain/guests/orphans'
import { closeEndedVisit } from '@/domain/guests/session'
import { requireBackofficeSection } from '@/lib/backoffice'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { requireTenant } from '@/lib/tenant'

/**
 * Handing out a way in, taking it back, and showing somebody the door.
 *
 * Three administrative acts on one space, gated the way everything else under
 * /t/[slug] is gated - `requireTenant()` proves membership, `hasRole()` proves
 * standing. Minting a link is not a member's act: it hands a stranger the
 * ability to walk into a room everybody else in the space is standing in, and
 * that is an owner's or an admin's decision to make.
 *
 * Every write runs through the service role, because `guest_links` has no write
 * policy at all. That is deliberate - see the migration - and it means these
 * functions are the only thing standing between a form and the table, so the
 * checks here are the authorization boundary rather than a convenience.
 */

const idSchema = z.string().uuid()

/*
 * The acts below are the cookie door to `hosting.ts`, which holds the rules and
 * the reasons. The phone's routes call the same functions with a bearer
 * context; see the note at the top of that file.
 *
 * The result types live there too and are imported from there, never
 * re-exported from here: a re-export in a 'use server' file is registered as an
 * action and throws on load (see src/lib/use-server-exports.test.ts).
 */

/** Mint a link, and hand back the URL to paste. */
export async function createGuestLink(
  slug: string,
  input: Parameters<typeof createGuestLinkFor>[1],
): Promise<MintResult> {
  return createGuestLinkFor(await requireTenant(slug), input)
}

/** Kill a link, and everybody it let in. */
export async function revokeGuestLink(slug: string, linkId: string): Promise<GuestResult> {
  return revokeGuestLinkFor(await requireTenant(slug), linkId)
}

/** Show one guest the door. They may come back on a live link. */
export async function removeGuest(slug: string, guestId: string): Promise<GuestResult> {
  return removeGuestFor(await requireTenant(slug), guestId)
}

/** Remove somebody and keep them out. */
export async function banGuest(
  slug: string,
  guestId: string,
  reason?: string,
): Promise<GuestResult> {
  return banGuestFor(await requireTenant(slug), guestId, reason)
}

/** Let somebody back in. The ban row goes; they still need a live link. */
export async function liftBan(slug: string, guestId: string): Promise<GuestResult> {
  return liftBanFor(await requireTenant(slug), guestId)
}

/** Everybody currently kept out of this space. */
export async function listBans(slug: string): Promise<BanView[]> {
  return listBansFor(await requireTenant(slug))
}



/**
 * A visitor ending their own visit.
 *
 * The counterpart to `removeGuest` above, with the roles reversed: that one is
 * a host showing somebody out, this one is the guest leaving of their own
 * accord - so it takes no slug from a form and trusts nothing the caller says
 * about who they are. The session's own id is the only id it touches.
 *
 * Why it deletes the account rather than just the admission row: an anonymous
 * account is not an account anybody has. Nobody signed up for it, nobody can
 * sign back into it - there is no password and no address to send one to - and
 * `enterAsGuest` mints a fresh one on the next click of a link. Leaving the
 * admission row behind would mean the reaper collects it hours later, and
 * leaving the *account* behind would mean a permanent row in `auth.users` for
 * every person who ever glanced at a lounge. So the honest thing is to take
 * both now, which is exactly what the reaper does on a timer.
 *
 * The `is_anonymous` guard is the same one the reaper makes, for the same
 * reason and with more at stake: this is reachable from a button. A member who
 * somehow reached it must not be able to delete their own paid account by
 * clicking "leave".
 *
 * Leaving a *match* is deliberately not this. A guest invited to the lounge who
 * wanders into a battle and leaves it again has not ended their visit - they
 * have walked out of a room - and evicting them from the space for it would be
 * a trap. The battle room navigates; only the space's own exit calls this.
 */
export async function leaveAsGuest(): Promise<GuestResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { ok: false, error: 'Nobody is signed in' }
  if (!user.is_anonymous) {
    // A member pressing this would be asking us to delete their account, which
    // is not what the button says.
    return { ok: false, error: 'Only a visitor can leave this way' }
  }

  const admin = createAdminClient()

  // The admissions first, so that a failure to delete the account still ends
  // the visit. The other order can leave somebody admitted to a space with no
  // account behind the id, which `tenant_role()` would go on honouring until
  // the row expired.
  const { error: rowError } = await admin
    .from('tenant_guests')
    .delete()
    .eq('guest_id', user.id)

  if (rowError) {
    return { ok: false, error: `Could not end the visit: ${rowError.message}` }
  }

  /**
   * Sign out before the account goes, so the browser is not left holding a
   * token for a user that no longer exists - which is what turns "leave" into
   * an unexplained error on the next navigation.
   *
   * Through `closeEndedVisit` rather than a bare `signOut()`, so that pressing
   * the button and being shown the door are the same act rather than two that
   * look alike. The admissions have just been deleted, so it finds nothing
   * vouching for this session and closes it - the identical condition the proxy
   * evaluates for somebody whose link merely ran out. That is what makes
   * leaving actually leave no matter which of the two happened.
   */
  await closeEndedVisit(supabase, user)

  // Through the same collector every other path uses, so the "is it anonymous,
  // does anything still vouch for it" pair of checks is written once. The visit
  // is over either way - the rows are gone and the session is closed - so a
  // failure here is housekeeping that failed, not the act failing.
  await reapOrphanedGuests([user.id])

  return { ok: true }
}

// ---------------------------------------------------------------------------
// The backoffice's copies
// ---------------------------------------------------------------------------
// Same two acts, reached by a different door. A backoffice admin is not
// necessarily a member of the space they are moderating - that is the whole
// point of a backoffice - so `requireTenant()` would refuse them, and these
// take the tenant id directly having proved platform-level standing instead.

export async function revokeGuestLinkAsAdmin(linkId: string): Promise<GuestResult> {
  if (!idSchema.safeParse(linkId).success) return { ok: false, error: 'Invalid link' }

  const { user, admin } = await requireBackofficeSection('access', 'write')

  const { data, error } = await admin
    .from('guest_links')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', linkId)
    .select('tenant_id')
    .maybeSingle()

  if (error) return { ok: false, error: `Could not revoke the link: ${error.message}` }
  if (!data) return { ok: false, error: 'That link no longer exists' }

  // Before the delete, for the reason `guestsAdmittedBy` gives.
  const admitted = await guestsAdmittedBy([linkId])

  const { error: ejectError } = await admin
    .from('tenant_guests')
    .delete()
    .eq('tenant_id', data.tenant_id)
    .eq('link_id', linkId)

  if (ejectError) {
    return {
      ok: false,
      error: 'The link is revoked, but its guests could not be removed.',
    }
  }

  await reapOrphanedGuests(admitted)

  await recordBackofficeAction({
    actor: user,
    section: 'access',
    action: 'guest-link.revoke',
    summary: `Revoked a guest link and ejected its guests`,
    detail: { linkId, tenantId: data.tenant_id },
  })

  revalidatePath('/ovaloffice/access')
  return { ok: true }
}

// ---------------------------------------------------------------------------
// Answering the door
// ---------------------------------------------------------------------------
// A link marked `requires_knock` leaves its holder standing outside with a row
// and no standing: `tenant_role()` answers null for them, so they can read
// nothing, join no Realtime topic and load no page in the space. These two
// functions are the only way out of that state, in either direction.
//
// Unlike everything above them, they are open to *any* member rather than to
// owners and admins. That is the point of a knock rather than an invitation -
// somebody is at the door of a room other people are already standing in, and
// requiring the owner to be online to answer would leave visitors waiting out
// their ten minutes in front of a room full of people who could see them.
//
// Guests cannot answer, which `hasRole` handles by omission: a visitor who was
// let in must not be able to hold the door open for the next one, or the first
// person through a forwarded link becomes the doorman.
//
// `DOORKEEPERS` itself lives in `./application.ts`, because the rail's poll -
// `src/app/api/t/[slug]/knocks/route.ts` - has to agree with these two about
// who may answer, and a `'use server'` module may export nothing but actions.

/** Let somebody waiting at the door in. */
export async function admitGuest(slug: string, guestId: string): Promise<GuestResult> {
  return admitGuestFor(await requireTenant(slug), guestId)
}

/** Turn somebody waiting at the door away. */
export async function refuseGuest(slug: string, guestId: string): Promise<GuestResult> {
  return refuseGuestFor(await requireTenant(slug), guestId)
}

/*
  Who is waiting, for whoever is looking at the rail, was a Server Action here.

  It is `GET /api/t/[slug]/knocks` now, and the route handler carries the whole
  reason. The short version: it is polled every eight seconds on every page, and
  a polled Server Action re-renders the page it is polled from.
*/


/**
 * The door a spoken code names, or a sentence saying why not.
 *
 * ---------------------------------------------------------------------------
 * Unauthenticated on purpose, and what that costs
 * ---------------------------------------------------------------------------
 * Whoever types a code has no account - that is the entire premise of a guest
 * link - so there is nobody to rate-limit by. Six characters is guessable, and
 * the migration says so out loud: a code is a *convenience*, not a credential.
 * What bounds the damage is that it names one link, dies when that link is
 * revoked, and that `LINK_TTL_DAYS` gives most of them a week. A door that must
 * not be guessed wants `requires_knock`, where somebody still has to be let in,
 * and that flag travels with the link the code resolves to.
 *
 * The refusals are deliberately one sentence, and the same one. "No such code"
 * and "that link is used up" would tell somebody guessing which half of the
 * space they had hit - the distinction is worth nothing to the person holding a
 * real code and worth something to the person trying every code.
 */
export type JoinResult = { ok: true; path: string } | { ok: false; error: string }

const NO_SUCH_DOOR = 'That code does not open anything. Check it and try again.'

export async function resolveJoinCode(input: string): Promise<JoinResult> {
  const code = normaliseJoinCode(input)
  // Refused without a query. A code that is not a code cannot be in the column,
  // and free text has no business reaching the database.
  if (!code) return { ok: false, error: NO_SUCH_DOOR }

  /*
   * Service role, because `guest_links` is not readable by anon and must not
   * become so. The row holds a token that opens a space; this reads it, checks
   * the link is live, and hands back only the path.
   */
  const admin = createAdminClient()

  const { data, error } = await admin
    .from('guest_links')
    .select('token, uses, max_uses, expires_at, revoked_at')
    .eq('code', code)
    .is('revoked_at', null)
    .maybeSingle()

  if (error || !data) return { ok: false, error: NO_SUCH_DOOR }

  /*
   * Expiry and uses checked here rather than in the query, because the partial
   * unique index cannot cover `now()` - see the migration. `linkProblem` is the
   * same function the door itself applies, so a code cannot admit somebody the
   * link would have turned away.
   */
  const problem = linkProblem({
    uses: data.uses,
    maxUses: data.max_uses,
    expiresAt: data.expires_at,
    revokedAt: data.revoked_at,
  })
  if (problem) return { ok: false, error: NO_SUCH_DOOR }

  return { ok: true, path: `/g/${data.token}` }
}

/** Invite somebody into one match - any member's act. See `match-invite.ts`. */
export async function inviteToMatch(slug: string, battleId: string): Promise<MintResult> {
  return inviteToMatchFor(await requireTenant(slug), battleId)
}
