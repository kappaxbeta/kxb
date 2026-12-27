import type { TenantEvent } from '@/domain/tenants/events'
import type { LiftTimeout, SetModerator, TimeOutMember } from '@/domain/tenants/commands'
import { DomainError } from '@/es/errors'
import type { TenantRoleName } from '@/lib/supabase/types'

/**
 * Moderators and timeouts: who may keep whom out of a space, and for how long.
 *
 * ---------------------------------------------------------------------------
 * A moderator is a member with a power, not a fourth role
 * ---------------------------------------------------------------------------
 * Chosen over `owner | admin | moderator | member` on purpose (2026-12-01). The
 * role is what `tenant_role()` answers, and every RLS policy and every
 * `hasRole` asks it - a new value there is a change to all of them, on the
 * live database. A flag beside the role changes nothing that already works: a
 * moderator is a member everywhere a member is checked, and the two things
 * they may do on top are asked of this file and nowhere else.
 *
 * ---------------------------------------------------------------------------
 * Who may time out whom
 * ---------------------------------------------------------------------------
 * The ladder the decider already has for removing people, with moderators
 * slotted under admins:
 *
 *   - nobody times out an owner, and nobody times out themself;
 *   - only an owner times out an admin;
 *   - an admin times out moderators and members;
 *   - a moderator times out members who are not moderators.
 *
 * The platform (`command.platform`) is above all of it, as everywhere.
 *
 * A timeout keeps somebody out of the space - both doors refuse them with the
 * time left (`resolveTenant`). It is not removal: their membership, their
 * things and their place in the roster all stay, and it ends on its own.
 */

/** The lengths offered: ten minutes, an hour, a day, a week. */
export const TIMEOUT_MINUTES = [10, 60, 1440, 10080] as const
export type TimeoutMinutes = (typeof TIMEOUT_MINUTES)[number]

export function isTimeoutMinutes(value: number): value is TimeoutMinutes {
  return (TIMEOUT_MINUTES as readonly number[]).includes(value)
}

/** What this file needs of the aggregate's state. */
interface ModeratedMember {
  role: TenantRoleName
  moderator?: boolean
  timedOutUntil?: string
}
interface ModeratedState {
  members: Readonly<Record<string, ModeratedMember>>
}

/** Same sentence as `requireRole`, on purpose: a refusal does not describe the ladder. */
function forbidden(): DomainError {
  return new DomainError('You do not have permission to do that in this space', 'forbidden')
}

/** How far up the ladder somebody stands. Higher may act on strictly lower. */
function rank(member: ModeratedMember | undefined): number {
  if (!member) return 0
  if (member.role === 'owner') return 4
  if (member.role === 'admin') return 3
  if (member.moderator) return 2
  return 1
}

function targetOf(state: ModeratedState, userId: string): ModeratedMember {
  const target = state.members[userId]
  if (!target) throw new DomainError('That person is not a member', 'not_a_member')
  return target
}

/** May the actor time this person out, or lift it? */
function requireAbove(
  state: ModeratedState,
  command: { actorId: string; userId: string; platform?: true },
): void {
  const target = targetOf(state, command.userId)
  if (command.actorId === command.userId) {
    throw new DomainError('You cannot time yourself out', 'self')
  }
  if (target.role === 'owner') {
    throw new DomainError('An owner cannot be timed out', 'owner')
  }
  if (command.platform) return
  const actor = state.members[command.actorId]
  if (rank(actor) < 2 || rank(actor) <= rank(target)) throw forbidden()
}

export function decideSetModerator(
  state: ModeratedState,
  command: SetModerator & { platform?: true },
): TenantEvent[] {
  const target = targetOf(state, command.userId)
  if (command.moderator && target.role !== 'member') {
    throw new DomainError('Owners and admins can already moderate', 'not_a_plain_member')
  }
  if (Boolean(target.moderator) === command.moderator) return []
  return [{ type: 'MemberModeratorSet', data: { userId: command.userId, moderator: command.moderator } }]
}

export function decideTimeOut(
  state: ModeratedState,
  command: TimeOutMember & { platform?: true },
): TenantEvent[] {
  requireAbove(state, command)
  const reason = command.reason?.trim() || null
  return [{ type: 'MemberTimedOut', data: { userId: command.userId, until: command.until, reason } }]
}

export function decideLiftTimeout(
  state: ModeratedState,
  command: LiftTimeout & { platform?: true },
): TenantEvent[] {
  requireAbove(state, command)
  if (!state.members[command.userId]?.timedOutUntil) return []
  return [{ type: 'MemberTimeoutLifted', data: { userId: command.userId } }]
}
