/** Invitations: spaces you have been asked into, and yes or no. */

import { z } from 'zod'

/**
 * Somebody has asked you into their space.
 *
 * The other way in, and the one the app could not do at all before: every other
 * screen lists spaces you already belong to. `invitedAt` is here because an
 * invitation from this morning and one from March are different things to be
 * looking at, and only the reader can say which.
 */
export interface InvitationSummary {
  tenantId: string
  slug: string
  name: string
  /** What you would be. Never `owner` - ownership is transferred, not invited. */
  role: 'admin' | 'member'
  invitedAt: string
}

export interface InvitationsResponse {
  invitations: InvitationSummary[]
}

/**
 * Answering one.
 *
 * The space is named by slug rather than by an invitation id, because the id
 * that identifies an invitation is resolved from the session inside the
 * database - a client that could name it could answer somebody else's.
 */
export const answerInvitationSchema = z.object({
  slug: z.string().trim().min(2).max(40),
  accept: z.boolean(),
})

export type AnswerInvitation = z.infer<typeof answerInvitationSchema>
