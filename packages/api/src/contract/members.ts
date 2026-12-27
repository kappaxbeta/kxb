/** The roster: who belongs to a space, who is asked in, and how much room is left. */

import { z } from 'zod'
import type { Role } from './common'

export interface MemberSummary {
  userId: string
  username: string
  role: Role
  joinedAt: string
  /** Has the moderator's powers on top of `member`. Optional for older servers. */
  moderator?: boolean
  /**
   * Timed out until this moment - only ever sent to somebody who may see it
   * (the person themself, owners, admins, moderators). Null or absent: not.
   */
  timedOutUntil?: string | null
}

/** Somebody asked in who has not answered yet. */
export interface PendingInvitation {
  /** The log's key for them - `user:<uuid>` or `token:<hex>`. What revoking names. */
  invitee: string
  /**
   * Their handle, or the address for somebody with no account yet - which only
   * owners and admins can see; a member reads "someone invited by email".
   */
  label: string
  role: Exclude<Role, 'owner'>
  invitedAt: string
}

export interface MembersResponse {
  members: MemberSummary[]
  /**
   * Everything below is optional only so an app reads an older server's
   * roster unchanged; a server that sends one sends all three.
   */
  invitations?: PendingInvitation[]
  /**
   * How full the space is. `taken` counts members *and* pending invitations,
   * as the server's own capacity check does, because an invitation holds its
   * place until it is answered. `limit` null is no limit, so "free" is
   * `limit - taken` only when there is one.
   */
  seats?: { limit: number | null; taken: number }
  /** Owners and admins of a live space: may invite, remove and revoke. */
  canManage?: boolean
  /** Owners, admins and moderators: may time people out and lift it. */
  canModerate?: boolean
  /** The owner: may make admins. Admins may make moderators (`canManage`). */
  canSetRoles?: boolean
}

/** The timeout lengths offered, in minutes: ten minutes, an hour, a day, a week. */
export const TIMEOUT_MINUTES = [10, 60, 1440, 10080] as const

/**
 * Change something about one member - `PATCH .../members`. One change per
 * request: their role (owner only), their moderator's powers (owner or admin),
 * a timeout, or lifting one (owner, admin or moderator, on somebody below
 * them). The server's decider has the last word on every one.
 */
export const memberChangeSchema = z.union([
  z.object({ userId: z.string().uuid(), role: z.enum(['admin', 'member']) }),
  z.object({ userId: z.string().uuid(), moderator: z.boolean() }),
  z.object({
    userId: z.string().uuid(),
    timeout: z.object({
      minutes: z.union([z.literal(10), z.literal(60), z.literal(1440), z.literal(10080)]),
      reason: z.string().trim().max(200).optional(),
    }),
  }),
  z.object({ userId: z.string().uuid(), liftTimeout: z.literal(true) }),
])
export type MemberChange = z.infer<typeof memberChangeSchema>

/**
 * Ask somebody in, by handle or by email address - `POST .../members`. An
 * address that belongs to an account becomes an invitation to that account;
 * one that does not waits for whoever signs up with it.
 */
export const inviteMemberRequestSchema = z.object({
  invitee: z.string().trim().min(1, 'Type a username or an email address').max(320),
  role: z.enum(['member', 'admin']),
})
export type InviteMemberRequest = z.infer<typeof inviteMemberRequestSchema>

/**
 * Take somebody out - `DELETE .../members`: a member by `userId`, or a pending
 * invitation by its `invitee` key. Owner or admin; the server's decider has the
 * last word on who may remove whom (an owner is not removable this way).
 */
export const removeMemberRequestSchema = z.union([
  z.object({ userId: z.string().uuid() }),
  z.object({ invitee: z.string().min(1).max(320) }),
])
export type RemoveMemberRequest = z.infer<typeof removeMemberRequestSchema>
