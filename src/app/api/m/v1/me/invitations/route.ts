import { NextResponse } from 'next/server'
import { answerInvitationSchema, type InvitationsResponse } from '@kxb/api'
import { acceptInvitationFor, declineInvitationFor } from '@/domain/tenants/invitations'
import { listMyInvitations } from '@/domain/tenants/queries'
import { apiError, requireBearerUser } from '@/lib/mobile/auth'

/**
 * Invitations waiting for this account, and answering one.
 *
 * The other way into a space, and the reason the lobby has a section for it:
 * somebody added you and you have never seen the place. Without this the app
 * could show you every space you already belong to and no way at all to join
 * the one you were asked to.
 *
 * Which invitation is yours is never sent by the client. `my_pending_invitations`
 * and `my_tenant_invitation` are SECURITY DEFINER and scoped to `auth.uid()`,
 * so the key that identifies an invitation is resolved from the verified
 * session on the far side of the database - a key a request could name would be
 * a key somebody could accept on another person's behalf.
 *
 * Accepting spends a seat, which is why it can refuse with a sentence: a space
 * at its seat cap says so. Declining is idempotent - an invitation that is
 * already gone is the outcome the caller wanted.
 */

export async function GET(request: Request) {
  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  const invitations = await listMyInvitations(auth.supabase)

  const body: InvitationsResponse = {
    invitations: invitations.map((invitation) => ({
      tenantId: invitation.tenantId,
      slug: invitation.tenantSlug,
      name: invitation.tenantName,
      /**
       * Narrowed on the way out, not asserted.
       *
       * `InvitableRoleName` excludes `owner` and the wire type excludes `guest`
       * too - a guest is a link rather than an invitation, and nothing invites
       * one. Anything else is drawn as a member, which is the smallest thing an
       * invitation can be worth: a row that read `guest` would promise a
       * standing the accept path cannot give.
       */
      role: invitation.role === 'admin' ? 'admin' : 'member',
      invitedAt: invitation.invitedAt,
    })),
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

export async function POST(request: Request) {
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }

  const parsed = answerInvitationSchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'Say which space, and yes or no.')

  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  const { user, supabase } = auth

  const answered = parsed.data.accept
    ? await acceptInvitationFor(supabase, user, parsed.data.slug)
    : await declineInvitationFor(supabase, user, parsed.data.slug)

  if (!answered.ok) return apiError('blocked', 403, answered.error)

  /**
   * 204, where the web redirects into a welcome window.
   *
   * Joining is the one moment where "which animal are you" is worth asking
   * rather than defaulting, and the web asks it on the way in. The app already
   * has that question on its own screen - Bodies - so the phone lands in the
   * space and the question stays where somebody can find it, rather than being
   * a wizard that has to be got past before the room can be seen.
   */
  return new NextResponse(null, { status: 204, headers: { 'cache-control': 'no-store' } })
}
