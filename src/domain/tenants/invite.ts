import 'server-only'
import { randomUUID } from 'node:crypto'
import { tenantLimit } from '@/domain/billing/quota'
import type { TenantCommand } from '@/domain/tenants/commands'
import { tokenInvitee, userInvitee } from '@/domain/tenants/events'
import { runTenantCommand, type TenantCommandResult } from '@/domain/tenants/run-command'
import { type TenantContext, writeBlockedReason } from '@/lib/tenant'
import { sendAccountInviteMail } from '@/domain/access/invite-mail'

type InvitableRole = Extract<TenantCommand, { type: 'InviteMember' }>['role']

/**
 * Invite somebody, by username or by email address, on a context the caller
 * already resolved - the web's `inviteMember` and the phone's
 * `POST /api/m/v1/spaces/[slug]/members` both come through here, so the two
 * doors cannot drift into different rules.
 *
 * The interesting work is deciding *how* to record the addressee, and it is the
 * whole of why this is longer than its neighbours:
 *
 *   * A username resolves to an account, and the invitation is recorded as
 *     `user:<uuid>`. Nothing about that person's mailbox is written anywhere.
 *
 *   * An email address is looked up too. If it belongs to an account, it also
 *     becomes `user:<uuid>` - you typed an address, and nothing recorded that
 *     you did. This is the common case for inviting a colleague, and it is why
 *     the log stays clean without anybody having to learn a new habit.
 *
 *   * Only an address with no account behind it needs the address itself kept,
 *     because there is no other way to recognise them when they sign up. It
 *     goes into tenant_invitation_emails - beside the log, readable by the
 *     owners and admins of this workspace, and deleted the moment the
 *     invitation resolves.
 *
 * Both lookups run through SECURITY DEFINER functions gated on the caller being
 * an owner or admin here, so this is not an account-enumeration oracle for
 * anybody who happens to be signed in.
 *
 * `invitee` and `role` arrive already validated (`inviteMemberSchema`).
 */
export async function inviteFor(
  context: TenantContext,
  invitee: string,
  role: InvitableRole,
): Promise<TenantCommandResult> {
  // Growing the workspace is using the product, so it stops when billing does.
  // Note what is *not* gated: leaving, role changes, and revoking invitations.
  // A lapsed subscription must never trap an owner inside a workspace they
  // cannot administer their way out of.
  const blocked = writeBlockedReason(context)
  if (blocked) return { ok: false, error: blocked }

  const { supabase, tenant, user } = context
  const isEmail = invitee.includes('@')

  const { data: foundUserId, error: lookupError } = await supabase.rpc(
    isEmail ? 'lookup_invitee_by_email' : 'lookup_invitee_by_username',
    isEmail
      ? { p_tenant_id: tenant.id, p_email: invitee }
      : { p_tenant_id: tenant.id, p_username: invitee },
  )

  if (lookupError) {
    return { ok: false, error: `Could not look that person up: ${lookupError.message}` }
  }

  // A username that belongs to nobody is a typo, and saying so is not a
  // disclosure - the caller can already invite anyone here by address.
  if (!isEmail && !foundUserId) {
    return { ok: false, error: `Nobody here goes by "${invitee}"` }
  }

  if (foundUserId === user.id) {
    return { ok: false, error: 'You are already in this space' }
  }

  let key: string
  /** An address with no account and no invitation here yet - see the mail below. */
  let newMailbox = false

  if (foundUserId) {
    key = userInvitee(foundUserId)
  } else {
    /**
     * Reuse the token of a pending invitation to the same address.
     *
     * Otherwise re-inviting somebody at a different role would mint a second
     * token for the same mailbox, and they would arrive to two invitations to
     * one workspace. The decider's "re-inviting is a correction" rule is keyed
     * on the invitee, so it only fires if the key is the same one.
     */
    const { data: pending, error: pendingError } = await supabase
      .from('tenant_invitation_emails')
      .select('invitee_key')
      .eq('tenant_id', tenant.id)
      .eq('email', invitee)
      .maybeSingle()

    if (pendingError) {
      return { ok: false, error: `Could not check pending invitations: ${pendingError.message}` }
    }

    key = pending?.invitee_key ?? tokenInvitee(randomUUID().replace(/-/g, ''))
    newMailbox = !pending

    /**
     * The address is written *before* the event, not after.
     *
     * If this insert fails the invitation simply never happens. If it ran
     * afterwards and failed, the log would hold an invitation whose addressee
     * could not be resolved by anybody - the invitee could not match it, and no
     * admin could see who it was for. An orphaned address row, by contrast, is
     * inert: nothing reads it without an invitation pointing at it, and the
     * next invite to that address picks it back up.
     */
    const { error: addressError } = await supabase.from('tenant_invitation_emails').upsert(
      {
        tenant_id: tenant.id,
        invitee_key: key,
        email: invitee,
      },
      { onConflict: 'tenant_id,invitee_key' },
    )

    if (addressError) {
      return { ok: false, error: `Could not save that invitation: ${addressError.message}` }
    }
  }

  // Read here rather than in the decider, which may not do I/O. Null is "no
  // limit", and is what a failed lookup resolves to - see `quota.ts`.
  //
  // `tenantLimit` and no longer `resolveSeatLimit`, which is the fix rather
  // than a tidy-up: that function reads the `seat_limit` flag alone, so it
  // answered with the *installation's* number and never with the one this space
  // bought. A free space and a EUR 12 space were handed the same cap. It looked
  // enforced and was not, which is worse than obviously missing.
  const seatLimit = await tenantLimit(supabase, tenant.id, 'seats')

  const result = await runTenantCommand(context, (actorId) => ({
    type: 'InviteMember',
    actorId,
    invitee: key,
    role,
    seatLimit,
  }))

  /**
   * An address with nobody behind it gets a mail; everybody else finds the
   * invitation on /invitations (or the phone's) when they next sign in.
   *
   * Only for a *new* invitation, never a re-invite of the same mailbox: a
   * correction of the role is not news to them, and each mail spends the
   * server-wide budget GoTrue shares with every sign-in link. And after the
   * event, so a refused invitation (a full space, a lapsed plan) sends nothing.
   *
   * A mail that fails does not fail the invitation: it stands, and the person
   * still finds it the day they sign up with that address. Said in the log
   * rather than to the inviter, who can do nothing about GoTrue's limits.
   */
  if (result.ok && newMailbox) {
    const sent = await sendAccountInviteMail(invitee)
    if (!sent.ok) console.warn(`[invite] mail to a new address was not sent: ${sent.error}`)
  }

  return result
}
