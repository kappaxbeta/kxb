import 'server-only'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import {
  admissionExpiry,
  DOORKEEPERS,
  guestArrival,
  guestLinkSchema,
  guestLinkUrl,
  linkExpiry,
  loungePath,
} from '@/domain/guests/application'
import { insertGuestLink } from '@/domain/guests/mint'
import { guestsAdmittedBy, reapOrphanedGuests } from '@/domain/guests/orphans'
import { env } from '@/lib/env'
import { createAdminClient } from '@/lib/supabase/admin'
import { hasRole, type TenantContext } from '@/lib/tenant'

/**
 * What a host does at the door: hand out a way in, take it back, show
 * somebody out, keep them out, let them back, answer a knock.
 *
 * ---------------------------------------------------------------------------
 * Why these take a context rather than a slug
 * ---------------------------------------------------------------------------
 * There are two doors to the same acts. The web's server actions in
 * `actions.ts` prove who is asking with a cookie (`requireTenant`); the phone's
 * routes under `/api/m/v1/spaces/[slug]/visitors` prove it with a bearer token
 * (`requireBearerTenant`). Both arrive at a `TenantContext`, and from there on
 * the rules are the same rules - so they are written once, here, the way
 * `lounge/goal-dispatch.ts` does it for goals. A copy per door is how one door
 * ends up letting an ordinary member revoke a link the other refuses.
 *
 * Not `'use server'`: nothing here may be called from a browser directly. The
 * role checks inside each function are the authorization boundary, because
 * every write runs through the service role and `guest_links` has no write
 * policy at all - see the migration.
 */

export type GuestResult = { ok: true } | { ok: false; error: string }

/**
 * Minting also hands back the finished URL.
 *
 * The rail does not need it - it re-reads the list and renders the token from
 * there - but the in-match button does: mid-match, "create a link" and "copy
 * it" have to be one click, and a second round trip to find the token you just
 * made would be a pause in the middle of a game.
 *
 * It is the whole URL rather than the token so that the origin is decided on
 * the server, where the deployment is known. A client building it from
 * `window.location` would paste `localhost` links into a chat from a laptop
 * running against staging.
 */
export type MintResult =
  | { ok: true; url: string; /** The spoken form, for reading out. */ code: string | null }
  | { ok: false; error: string }

const idSchema = z.string().uuid()

/**
 * Where the two admin surfaces live, so a mutation refreshes whichever one the
 * caller is looking at without either needing to know about the other.
 */
function refresh(slug: string): void {
  // The space half, not `/settings` itself: that path is a redirect now, and
  // the banner form that lists these links renders one segment further down.
  revalidatePath(`/t/${slug}/settings/space`)
  revalidatePath('/ovaloffice/access')
}

/** Mint a link, and hand back the URL to paste. */
export async function createGuestLinkFor(
  context: TenantContext,
  input: {
    label?: string
    maxUses?: number | null
    days?: number
    requiresKnock?: boolean
    /** Where this link lets out. Confined to the space; null means the lounge. */
    destination?: string | null
  },
): Promise<MintResult> {
  const parsed = guestLinkSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid link' }
  }

  // Owners and admins always; members too where the space switched
  // `member_invites` on - an owner's choice, off until made (see events.ts).
  const membersMay = context.tenant.capabilities.member_invites === true && hasRole(context, ['member'])
  if (!hasRole(context, ['owner', 'admin']) && !membersMay) {
    return { ok: false, error: 'Only an owner or admin can create a guest link' }
  }

  /*
   * Confined here as well as on redemption, and both are meant.
   *
   * This one keeps a bad path out of the database, so an admin who mistypes
   * finds out now rather than through a guest landing in the wrong room. The
   * one in `enterAsGuest` is the check that counts - it is the only one that
   * runs on a row that might have been written before this line existed, or by
   * anything holding the service role.
   *
   * `guestArrival` answers with the lounge path for anything it refuses, so
   * that is normalised back to NULL: the lounge is what NULL already means, and
   * storing it spelled out would make every default look like a choice.
   */
  const arrival = guestArrival(parsed.data.destination, context.tenant.slug)
  const destination = arrival === loungePath(context.tenant.slug) ? null : arrival

  // The token, the spoken code and the collision retry - see `insertGuestLink`.
  const minted = await insertGuestLink(createAdminClient(), {
    tenant_id: context.tenant.id,
    label: parsed.data.label || null,
    max_uses: parsed.data.maxUses,
    requires_knock: parsed.data.requiresKnock,
    destination,
    expires_at: linkExpiry(parsed.data.days),
    created_by: context.user.id,
  })
  if (!minted.ok) return minted

  refresh(context.tenant.slug)
  return { ok: true, url: guestLinkUrl(env.appUrl(), minted.token), code: minted.code }
}

/**
 * Kill a link, and everybody it let in.
 *
 * The second half is the part worth being deliberate about. Revoking a link
 * that leaves its guests standing in the room is the behaviour nobody wants and
 * everybody assumes they are getting - an admin revokes a link *because* they
 * want the people it admitted gone, and discovering an hour later that the
 * strangers are still there is the bug that makes the feature untrustworthy.
 *
 * The link is revoked rather than deleted, for the reason the invite list gives:
 * the row is the record that access was granted, and a link that vanishes takes
 * the answer to "how did they get in" with it. The admissions underneath it are
 * deleted, because those are not a record of anything - they are a fact about
 * who is currently in a room, and that fact has just changed.
 */
export async function revokeGuestLinkFor(
  context: TenantContext,
  linkId: string,
): Promise<GuestResult> {
  if (!idSchema.safeParse(linkId).success) {
    return { ok: false, error: 'Invalid link' }
  }

  if (!hasRole(context, ['owner', 'admin'])) {
    return { ok: false, error: 'Only an owner or admin can revoke a guest link' }
  }

  const admin = createAdminClient()

  // Scoped by tenant as well as id. The id came from a form, and a link id from
  // another space would otherwise be revocable by anybody who could guess one.
  const { error } = await admin
    .from('guest_links')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', linkId)
    .eq('tenant_id', context.tenant.id)

  if (error) return { ok: false, error: `Could not revoke the link: ${error.message}` }

  // Read before the delete: once the rows are gone there is nothing left to
  // say whose accounts they were. See `guestsAdmittedBy`.
  const admitted = await guestsAdmittedBy([linkId])

  const { error: ejectError } = await admin
    .from('tenant_guests')
    .delete()
    .eq('tenant_id', context.tenant.id)
    .eq('link_id', linkId)

  if (ejectError) {
    // The link is dead either way, which is the half that matters - nobody new
    // gets in. Say so rather than reporting a clean success, because an admin
    // who thinks the room is empty and finds it is not will trust nothing here
    // again.
    return {
      ok: false,
      error:
        'The link is revoked, but the guests it let in could not be removed. Try removing them individually.',
    }
  }

  /**
   * And the accounts behind them, if nothing else vouches for them.
   *
   * An anonymous account with no admission left refers to nobody - it cannot be
   * signed into and a new link mints a fresh one - so leaving it behind means a
   * permanent `auth.users` row per person every revoked link ever admitted. The
   * cron reaper never collected these: it looks for admissions that *expired*,
   * and a revoked one leaves no row to expire.
   */
  await reapOrphanedGuests(admitted)

  refresh(context.tenant.slug)
  return { ok: true }
}

/**
 * Show one guest the door.
 *
 * A delete, not a flag, and that is what makes it instant: `tenant_role()`
 * consults this table on every query, so the row going away is the ejection.
 * There is no session to invalidate and nothing to expire, because a guest's
 * standing was only ever this row.
 *
 * What it does not do is stop them coming back, if the link that let them in is
 * still live and still has uses on it. That is the honest behaviour rather than
 * an oversight - kicking somebody and revoking the way they got in are
 * different decisions, and an admin who wants both has both buttons.
 */
export async function removeGuestFor(context: TenantContext, guestId: string): Promise<GuestResult> {
  if (!idSchema.safeParse(guestId).success) {
    return { ok: false, error: 'Invalid guest' }
  }

  if (!hasRole(context, ['owner', 'admin'])) {
    return { ok: false, error: 'Only an owner or admin can remove a guest' }
  }

  const admin = createAdminClient()

  const { error } = await admin
    .from('tenant_guests')
    .delete()
    .eq('tenant_id', context.tenant.id)
    .eq('guest_id', guestId)

  if (error) return { ok: false, error: `Could not remove the guest: ${error.message}` }

  // If that was their last admission anywhere, the account behind it now refers
  // to nobody - see `reapOrphanedGuests`.
  await reapOrphanedGuests([guestId])

  refresh(context.tenant.slug)
  return { ok: true }
}

/**
 * Remove somebody and keep them out.
 *
 * `removeGuest` above throws somebody out; this is the version that survives
 * them clicking the link again. The difference matters at an event, where the
 * link is public in a Discord announcement and following it a second time mints
 * a brand new anonymous identity - so a plain removal lasts about ten seconds
 * against anybody who noticed.
 *
 * The eviction is not done here. Inserting the row fires `evict_on_ban`, which
 * deletes the admission and the occupancy in the same transaction - so a ban
 * written by any route at all takes effect, including the import at the end of
 * an event.
 *
 * ----------------------------------------------------------------------------
 * What to tell the admin
 * ----------------------------------------------------------------------------
 * This stops the same session, and it does not stop a private window. That is
 * a property of anything keyed to a browser and it is stated in the UI rather
 * than hidden, because an admin who believes a ban is absolute will not reach
 * for the control that actually is: revoking the link, which ejects everybody
 * it admitted and forces a new one to be handed out. See the migration header.
 */
export async function banGuestFor(
  context: TenantContext,
  guestId: string,
  reason?: string,
): Promise<GuestResult> {
  if (!idSchema.safeParse(guestId).success) {
    return { ok: false, error: 'Invalid guest' }
  }

  if (!hasRole(context, ['owner', 'admin'])) {
    return { ok: false, error: 'Only an owner or admin can remove a guest' }
  }

  const admin = createAdminClient()

  // Their door name, read before the trigger deletes the row that holds it.
  // Without it the ban list is a column of uuids, which is unreadable to the
  // person who has to decide whether to lift one.
  const { data: guest } = await admin
    .from('tenant_guests')
    .select('display_name')
    .eq('tenant_id', context.tenant.id)
    .eq('guest_id', guestId)
    .maybeSingle()

  const { error } = await admin.from('tenant_bans').upsert(
    {
      tenant_id: context.tenant.id,
      guest_id: guestId,
      display_name: guest?.display_name ?? null,
      banned_by: context.user.id,
      reason: reason?.trim() || null,
    },
    { onConflict: 'tenant_id,guest_id' },
  )

  if (error) return { ok: false, error: `Could not ban that guest: ${error.message}` }

  await reapOrphanedGuests([guestId])

  refresh(context.tenant.slug)
  return { ok: true }
}

/** Let somebody back in. The ban row goes; they still need a live link. */
export async function liftBanFor(context: TenantContext, guestId: string): Promise<GuestResult> {
  if (!idSchema.safeParse(guestId).success) {
    return { ok: false, error: 'Invalid guest' }
  }

  if (!hasRole(context, ['owner', 'admin'])) {
    return { ok: false, error: 'Only an owner or admin can lift a ban' }
  }

  const { error } = await createAdminClient()
    .from('tenant_bans')
    .delete()
    .eq('tenant_id', context.tenant.id)
    .eq('guest_id', guestId)

  if (error) return { ok: false, error: `Could not lift the ban: ${error.message}` }

  refresh(context.tenant.slug)
  return { ok: true }
}

export interface BanView {
  guestId: string
  displayName: string | null
  reason: string | null
  createdAt: string
}

/** Everybody currently kept out of this space. */
export async function listBansFor(context: TenantContext): Promise<BanView[]> {
  if (!hasRole(context, ['owner', 'admin'])) return []

  const { data } = await createAdminClient()
    .from('tenant_bans')
    .select('guest_id, display_name, reason, created_at')
    .eq('tenant_id', context.tenant.id)
    .order('created_at', { ascending: false })

  return (data ?? []).map((row) => ({
    guestId: row.guest_id as string,
    displayName: row.display_name as string | null,
    reason: row.reason as string | null,
    createdAt: row.created_at as string,
  }))
}

/**
 * Let somebody in.
 *
 * Two writes that have to happen in this order and mean different things.
 *
 * The admission itself is stamping `admitted_at` *and* pushing `expires_at` out
 * from the knock's ten minutes to a full visit - a knock that was answered has
 * to stop being a knock in both senses, or the visitor is let in and swept off
 * the floor by the reaper a few minutes later.
 *
 * Counting the use comes second and only now, which is the deliberate part. A
 * single-use knock link that spent its one use on somebody who was turned away
 * would be a link that can never admit anybody - the visitor is refused, the
 * link is dead, and the person who sent it has no idea why. So a use is what an
 * admission costs, not what an attempt costs.
 */
export async function admitGuestFor(context: TenantContext, guestId: string): Promise<GuestResult> {
  if (!idSchema.safeParse(guestId).success) {
    return { ok: false, error: 'Invalid guest' }
  }

  if (!hasRole(context, DOORKEEPERS)) {
    return { ok: false, error: 'Only somebody in this space can answer the door' }
  }

  const admin = createAdminClient()

  const { data: knocking, error } = await admin
    .from('tenant_guests')
    .update({
      admitted_at: new Date().toISOString(),
      expires_at: admissionExpiry(),
    })
    .eq('tenant_id', context.tenant.id)
    .eq('guest_id', guestId)
    // Scoped to somebody actually waiting. Without it, this doubles as a way to
    // silently extend any guest's visit by pressing a button meant for a door.
    .is('admitted_at', null)
    .gt('expires_at', new Date().toISOString())
    .select('link_id')
    .maybeSingle()

  if (error) return { ok: false, error: `Could not let them in: ${error.message}` }
  if (!knocking) {
    // Gave up, timed out, or somebody else answered first. All three are the
    // same thing to the person clicking, and none of them is an error worth
    // dressing up as one.
    return { ok: false, error: 'They are not waiting any more' }
  }

  if (knocking.link_id) {
    const { data: link } = await admin
      .from('guest_links')
      .select('uses')
      .eq('id', knocking.link_id)
      .maybeSingle()

    if (link) {
      // Read-then-write, with the same slack the door itself accepts on this
      // column - see the note on the race in enter.ts. Two admins answering two
      // knocks in the same instant can undercount by one, which costs a link one
      // extra admission and nothing else.
      await admin
        .from('guest_links')
        .update({ uses: link.uses + 1 })
        .eq('id', knocking.link_id)
    }
  }

  refresh(context.tenant.slug)
  return { ok: true }
}

/**
 * Turn somebody away.
 *
 * The row is deleted rather than marked refused, which is the same choice
 * `removeGuest` makes and has the same consequence: there is nothing left to
 * expire and nothing to clean up, and the waiting page finds no row and says
 * so. It also means a refusal is not a record - if the same person knocks again
 * on a link that still has uses, nothing here remembers the first time. That is
 * intended. A knock is a question about right now, and a permanent no is what
 * revoking the link is for.
 */
export async function refuseGuestFor(context: TenantContext, guestId: string): Promise<GuestResult> {
  if (!idSchema.safeParse(guestId).success) {
    return { ok: false, error: 'Invalid guest' }
  }

  if (!hasRole(context, DOORKEEPERS)) {
    return { ok: false, error: 'Only somebody in this space can answer the door' }
  }

  const admin = createAdminClient()

  const { error } = await admin
    .from('tenant_guests')
    .delete()
    .eq('tenant_id', context.tenant.id)
    .eq('guest_id', guestId)
    // Only somebody still outside. A refusal that could reach an admitted guest
    // would be an eject wearing the wrong label, and eject is `removeGuest`,
    // which is owner-and-admin only for good reason.
    .is('admitted_at', null)

  if (error) return { ok: false, error: `Could not turn them away: ${error.message}` }

  refresh(context.tenant.slug)
  return { ok: true }
}
