/** The arcade: the levels this space can play, and moving them between shelves. */

import type { ArcadeMove, ArcadeResponse, ArcadeRoom } from '../contract'
import type { Request } from './core'

export interface ArcadeApi {
  /** `page` is how many times "more" was pressed; each answer holds all pages up to it. */
  arcade(slug: string, page?: number): Promise<ArcadeResponse>
  moveLevel(slug: string, move: ArcadeMove): Promise<{ ok: true }>
  /** Open a room that is this level. Owner or admin. */
  openLevelRoom(slug: string, room: ArcadeRoom): Promise<{ roomId: string; slug: string }>
}

export function arcadeApi(request: Request): ArcadeApi {
  const base = (slug: string) => `/spaces/${encodeURIComponent(slug)}/arcade`

  return {
    arcade: (slug, page) =>
      request<ArcadeResponse>(base(slug), { query: { page: page || undefined } }),
    moveLevel: (slug, move) => request<{ ok: true }>(base(slug), { method: 'POST', body: move }),
    openLevelRoom: (slug, room) =>
      request<{ roomId: string; slug: string }>(`${base(slug)}/rooms`, { method: 'POST', body: room }),
  }
}
