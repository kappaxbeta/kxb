/** Visitors: the links a space has handed out, who they let in, and taking it back. */

import { z } from 'zod'

/**
 * One way in, as the phone draws it.
 *
 * The finished `url` and the spoken `code` rather than the token, for the reason
 * the web's own mint gives: the origin is decided by the server, which knows
 * the deployment, and a phone building a link from whatever address it reached
 * the service by would share `192.168…` links into a group chat.
 *
 * Revoked and expired links are in the list too. It is the answer to "who did
 * I give access to", and a link that vanished when it died would take that
 * answer with it - so the row stays and says it is dead.
 */
export interface VisitorLinkView {
  id: string
  url: string
  /** Six characters, typed at /join or read out loud. Null for links older than codes. */
  code: string | null
  label: string | null
  /** Where following it puts somebody. `name` is the room's or the match's, once known. */
  landing: { kind: 'lounge' | 'room' | 'match'; name: string | null }
  /** Null is an open link. */
  maxUses: number | null
  uses: number
  expiresAt: string | null
  revokedAt: string | null
  createdAt: string
  /** Does somebody inside have to let its holder in? */
  requiresKnock: boolean
  /** How many people it let in who are still here - what revoking it would show the door. */
  liveGuests: number
}

/** Somebody inside on a link. */
export interface VisitorGuestView {
  guestId: string
  displayName: string
  /** The link that let them in, to say which row they came through. */
  linkId: string | null
  joinedAt: string
  expiresAt: string
}

/** Somebody at the door of a knock link, waiting to be answered. */
export interface VisitorKnockView {
  guestId: string
  displayName: string
  avatar: string | null
  knockedAt: string
  expiresAt: string
}

/** Somebody kept out. A ban lasts until it is lifted, and survives their clicking the link again. */
export interface VisitorBanView {
  guestId: string
  displayName: string | null
  reason: string | null
  createdAt: string
}

/**
 * The whole door at once.
 *
 * `canManage` is the owner's and admin's standing: minting, revoking, removing
 * and banning. Everybody else in the space may still answer a knock - the web
 * draws the same line (`DOORKEEPERS`) - so for them `knocks` is filled and the
 * other three lists are empty rather than refused. The phone hides what it
 * cannot do instead of drawing buttons that would only be turned away.
 */
export interface VisitorsResponse {
  canManage: boolean
  links: VisitorLinkView[]
  guests: VisitorGuestView[]
  knocks: VisitorKnockView[]
  bans: VisitorBanView[]
}

/**
 * Minting a link from the phone.
 *
 * Everything optional, and the defaults are the web's: open, a week, no knock,
 * into the lounge. `roomId` lands the guest in that room instead - the world's
 * Invite tab sends the room it is standing in. A link into one match is
 * `inviteToMatch`, which any member may make, not this.
 *
 * Owners and admins may mint; members too where the space has
 * `member_invites` on (`SpaceView.memberInvites`).
 */
export const newVisitorLinkSchema = z.object({
  label: z.string().trim().max(60).optional(),
  maxUses: z.number().int().min(1).max(500).nullable().optional(),
  days: z.number().int().min(1).max(30).optional(),
  requiresKnock: z.boolean().optional(),
  roomId: z.string().uuid().optional(),
})

export type NewVisitorLink = z.infer<typeof newVisitorLinkSchema>

/** What a mint answers with: the link to share, and its spoken form. */
export interface MintedLinkResponse {
  url: string
  code: string | null
}

/**
 * What to do about one person.
 *
 * - `remove` shows a guest out. They can come back on a live link.
 * - `ban` shows them out and keeps them out; `unban` lifts it.
 * - `admit` and `refuse` answer a knock.
 *
 * One route with a verb rather than five routes, because the subject is the
 * same person every time and the phone holds one row with a few buttons on it.
 */
export const visitorActSchema = z.discriminatedUnion('act', [
  z.object({ act: z.literal('remove') }),
  z.object({ act: z.literal('ban'), reason: z.string().trim().max(200).optional() }),
  z.object({ act: z.literal('unban') }),
  z.object({ act: z.literal('admit') }),
  z.object({ act: z.literal('refuse') }),
])

export type VisitorAct = z.infer<typeof visitorActSchema>

/** An invitation into one match, which any member of the space may make. */
export const matchInviteSchema = z.object({ battleId: z.string().uuid() })

export type MatchInvite = z.infer<typeof matchInviteSchema>
