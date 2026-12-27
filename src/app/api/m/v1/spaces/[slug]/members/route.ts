import { NextResponse } from 'next/server'
import {
  type MembersResponse,
  inviteMemberRequestSchema,
  memberChangeSchema,
  removeMemberRequestSchema,
} from '@kxb/api'
import { tenantLimit } from '@/domain/billing/quota'
import { inviteeKeySchema, inviteMemberSchema, memberIdSchema } from '@/domain/tenants/commands'
import { inviteFor } from '@/domain/tenants/invite'
import { readModeration } from '@/domain/tenants/moderation-queries'
import { listInvitations, listMembers } from '@/domain/tenants/queries'
import { runTenantCommand } from '@/domain/tenants/run-command'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'
import { hasRole } from '@/lib/tenant'

/**
 * Who is in this space, who has been asked in, and how much room is left.
 *
 * Members only, and the guard says so out loud: `{ guests: false }` overrides
 * the API's default, because the roster is the workspace rather than the
 * lounge. A guest on a link may see who is *standing in the room* - that is
 * presence, and it is drawn from the world's own heartbeats - and has no claim
 * on the list of everybody who has ever joined.
 *
 * The refusal is a 404 rather than a 403, matching `requireTenant`: a page that
 * explains what it would have been is an advertisement for something the reader
 * cannot have.
 *
 * The same three reads the web's members page makes (`listMembers`,
 * `listInvitations`, and the seat limit `inviteFor` checks against), so the
 * phone's "free places" is the number an invitation would actually be refused
 * at. `canManage` mirrors the page's `canInvite`: it only decides what the app
 * draws, and the decider still refuses anything it should.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const { supabase, tenant, user } = door.context

  const [members, invitations, limit, moderation] = await Promise.all([
    listMembers(supabase, tenant.id),
    listInvitations(supabase, tenant.id),
    tenantLimit(supabase, tenant.id, 'seats'),
    readModeration(supabase, tenant.id),
  ])

  const runsIt = hasRole(door.context, ['owner', 'admin'])
  const body: MembersResponse = {
    members: members.map((one) => ({
      ...one,
      moderator: moderation.moderators.has(one.userId),
      timedOutUntil: moderation.timedOut.get(one.userId) ?? null,
    })),
    invitations: invitations.map((one) => ({
      invitee: one.invitee,
      label: one.label,
      role: one.role,
      invitedAt: one.invitedAt,
    })),
    seats: { limit, taken: members.length + invitations.length },
    canManage: runsIt && !tenant.archived,
    canModerate: (runsIt || moderation.moderators.has(user.id)) && !tenant.archived,
    canSetRoles: hasRole(door.context, ['owner']) && !tenant.archived,
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

/**
 * Ask somebody in - the web's Invite form (`inviteMember`), for the phone.
 *
 * By handle or by address, one field, the `@` decides; `inviteFor` is the
 * web's own code, so a full space, a typo'd handle and a lapsed subscription
 * are refused here with the same sentences.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const payload = await request.json().catch(() => null)
  const wire = inviteMemberRequestSchema.safeParse(payload)
  if (!wire.success) {
    return apiError('invalid', 400, wire.error.issues[0]?.message ?? 'That is not an invitation.')
  }
  // The domain's own schema too: it is the one that knows what a handle may be.
  const parsed = inviteMemberSchema.safeParse(wire.data)
  if (!parsed.success) {
    return apiError('invalid', 400, parsed.error.issues[0]?.message ?? 'That is not an invitation.')
  }

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const result = await inviteFor(door.context, parsed.data.invitee, parsed.data.role)
  if (!result.ok) return apiError('blocked', 403, result.error)

  return new NextResponse(null, { status: 204, headers: { 'cache-control': 'no-store' } })
}

/**
 * Take somebody out: a member (`RemoveMember`) or a pending invitation
 * (`RevokeInvitation`) - the web's Remove and Revoke buttons. The decider is
 * what refuses a member removing anybody, or anybody removing an owner.
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const payload = await request.json().catch(() => null)
  const wire = removeMemberRequestSchema.safeParse(payload)
  if (!wire.success) return apiError('invalid', 400, 'Say who to remove.')

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  let result
  if ('userId' in wire.data) {
    const member = memberIdSchema.safeParse(wire.data)
    if (!member.success) return apiError('invalid', 400, 'Invalid member')
    const { userId } = member.data
    result = await runTenantCommand(door.context, (actorId) => ({ type: 'RemoveMember', actorId, userId }))
  } else {
    const key = inviteeKeySchema.safeParse(wire.data)
    if (!key.success) return apiError('invalid', 400, 'Invalid invitation')
    const { invitee } = key.data
    result = await runTenantCommand(door.context, (actorId) => ({ type: 'RevokeInvitation', actorId, invitee }))
  }
  if (!result.ok) return apiError('blocked', 403, result.error)

  return new NextResponse(null, { status: 204, headers: { 'cache-control': 'no-store' } })
}

/**
 * Change one member: their role, their moderator's powers, a timeout, or
 * lifting one. Each is one command the web's members page also issues (or will
 * - roles today, moderation from the phone first), and the decider refuses
 * whatever the asker may not do, with its own sentence: see moderation.ts for
 * the ladder.
 *
 * The timeout's end is computed here, from one of four lengths, and travels in
 * the command - the decider has no clock, and a command carrying a moment
 * replays to the same state where one carrying "ten minutes" would not.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const payload = await request.json().catch(() => null)
  const wire = memberChangeSchema.safeParse(payload)
  if (!wire.success) return apiError('invalid', 400, 'Say who, and what to change.')

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const change = wire.data
  const { userId } = change
  const result = await runTenantCommand(door.context, (actorId) => {
    if ('role' in change) return { type: 'ChangeMemberRole', actorId, userId, role: change.role }
    if ('moderator' in change) return { type: 'SetModerator', actorId, userId, moderator: change.moderator }
    if ('timeout' in change) {
      const until = new Date(Date.now() + change.timeout.minutes * 60_000).toISOString()
      return { type: 'TimeOutMember', actorId, userId, until, reason: change.timeout.reason ?? null }
    }
    return { type: 'LiftTimeout', actorId, userId }
  })
  if (!result.ok) return apiError('blocked', 403, result.error)

  return new NextResponse(null, { status: 204, headers: { 'cache-control': 'no-store' } })
}
