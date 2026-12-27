/** Reporting and blocking. See the contract's note. */

import type { BlockedResponse, SpaceReportBody, WorldReportReasonId } from '../contract'
import type { Request } from './core'

export interface ModerationApi {
  reportMessage(slug: string, messageId: string, reason: string): Promise<{ ok: true }>
  /** A notice on the pinwall. Refused for your own notice and for a guest. */
  reportPost(slug: string, postId: string, reason: string): Promise<{ ok: true }>
  reportSpace(slug: string, body: SpaceReportBody): Promise<{ ok: true }>
  /** A community world, off the Worlds tab. */
  reportWorld(slug: string, id: string, reason: WorldReportReasonId): Promise<{ ok: true }>
  /** A blueprint somebody shared, off the Thingiverse shelf. */
  reportBlueprint(slug: string, id: string, reason: string): Promise<{ ok: true }>
  blocked(): Promise<BlockedResponse>
  block(userId: string): Promise<{ ok: true }>
  unblock(userId: string): Promise<{ ok: true }>
}

export function moderationApi(request: Request): ModerationApi {
  const space = (slug: string) => `/spaces/${encodeURIComponent(slug)}`
  return {
    reportMessage: (slug, messageId, reason) =>
      request<{ ok: true }>(`${space(slug)}/chat/report`, {
        method: 'POST',
        body: { messageId, reason },
      }),
    reportPost: (slug, postId, reason) =>
      request<{ ok: true }>(`${space(slug)}/board/${encodeURIComponent(postId)}/report`, {
        method: 'POST',
        body: { reason },
      }),
    reportSpace: (slug, body) =>
      request<{ ok: true }>(`${space(slug)}/report`, { method: 'POST', body }),
    reportWorld: (slug, id, reason) =>
      request<{ ok: true }>(`${space(slug)}/grounds/${encodeURIComponent(id)}/report`, {
        method: 'POST',
        body: { reason },
      }),
    reportBlueprint: (slug, id, reason) =>
      request<{ ok: true }>(`${space(slug)}/things/${encodeURIComponent(id)}/report`, {
        method: 'POST',
        body: { reason },
      }),
    blocked: () => request<BlockedResponse>('/me/blocks'),
    block: (userId) => request<{ ok: true }>('/me/blocks', { method: 'POST', body: { userId } }),
    unblock: (userId) => request<{ ok: true }>('/me/blocks', { method: 'DELETE', body: { userId } }),
  }
}
