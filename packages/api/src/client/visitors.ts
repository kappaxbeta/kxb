/** Visitors: the links a space has handed out, who they let in, and taking it back. */

import type {
  MatchInvite,
  MintedLinkResponse,
  NewVisitorLink,
  VisitorAct,
  VisitorsResponse,
} from '../contract'
import type { Request } from './core'

export interface VisitorsApi {
  /** Links, guests inside, knocks at the door and bans - see `VisitorsResponse`. */
  visitors(slug: string): Promise<VisitorsResponse>
  /** A new guest link into the lounge. Owners and admins. */
  mintVisitorLink(slug: string, link: NewVisitorLink): Promise<MintedLinkResponse>
  /** Kill a link and show everybody it let in the door. Owners and admins. */
  revokeVisitorLink(slug: string, linkId: string): Promise<void>
  /** Remove, ban, unban, admit or refuse one person. */
  actOnVisitor(slug: string, guestId: string, act: VisitorAct): Promise<void>
  /** A day-long link into one match. Any member. */
  inviteToMatch(slug: string, invite: MatchInvite): Promise<MintedLinkResponse>
}

export function visitorsApi(request: Request): VisitorsApi {
  const base = (slug: string) => `/spaces/${encodeURIComponent(slug)}/visitors`

  return {
    visitors: (slug) => request<VisitorsResponse>(base(slug)),
    mintVisitorLink: (slug, link) =>
      request<MintedLinkResponse>(`${base(slug)}/links`, { method: 'POST', body: link }),
    revokeVisitorLink: (slug, linkId) =>
      request<void>(`${base(slug)}/links/${encodeURIComponent(linkId)}`, { method: 'DELETE' }),
    actOnVisitor: (slug, guestId, act) =>
      request<void>(`${base(slug)}/guests/${encodeURIComponent(guestId)}`, {
        method: 'POST',
        body: act,
      }),
    inviteToMatch: (slug, invite) =>
      request<MintedLinkResponse>(`${base(slug)}/match-invite`, { method: 'POST', body: invite }),
  }
}
