/** The board: read the notices, post one, react to one. */

import type { BoardResponse, NewPost } from '../contract'
import type { Request } from './core'

export interface BoardApi {
  board(slug: string): Promise<BoardResponse>
  post(slug: string, post: NewPost): Promise<{ id: string }>
  react(slug: string, postId: string, emote: number): Promise<{ ok: true }>
}

export function boardApi(request: Request): BoardApi {
  const base = (slug: string) => `/spaces/${encodeURIComponent(slug)}/board`
  return {
    board: (slug) => request<BoardResponse>(base(slug)),
    post: (slug, post) =>
      request<{ id: string }>(base(slug), { method: 'POST', body: post }),
    react: (slug, postId, emote) =>
      request<{ ok: true }>(`${base(slug)}/${encodeURIComponent(postId)}/reactions`, {
        method: 'POST',
        body: { emote },
      }),
  }
}
