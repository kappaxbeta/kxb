/** Who belongs to a space, asking somebody in, and taking somebody out. */

import type { InviteMemberRequest, MemberChange, MembersResponse, RemoveMemberRequest } from '../contract'
import type { Request } from './core'

export interface MembersApi {
  /** The roster, the pending invitations, and how full the space is. */
  members(slug: string): Promise<MembersResponse>
  /** By handle or email address. Owner or admin; refused with the server's sentence when full. */
  inviteMember(slug: string, invite: InviteMemberRequest): Promise<void>
  /** A member by `userId`, or a pending invitation by its `invitee` key. Owner or admin. */
  removeMember(slug: string, who: RemoveMemberRequest): Promise<void>
  /** A role, moderator's powers, a timeout or lifting one - see `memberChangeSchema`. */
  changeMember(slug: string, change: MemberChange): Promise<void>
}

export function membersApi(request: Request): MembersApi {
  const path = (slug: string) => `/spaces/${encodeURIComponent(slug)}/members`
  return {
    members: (slug) => request<MembersResponse>(path(slug)),
    inviteMember: (slug, invite) => request<void>(path(slug), { method: 'POST', body: invite }),
    removeMember: (slug, who) => request<void>(path(slug), { method: 'DELETE', body: who }),
    changeMember: (slug, change) => request<void>(path(slug), { method: 'PATCH', body: change }),
  }
}
