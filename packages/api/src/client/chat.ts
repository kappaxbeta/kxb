/** One room's scrollback, and saying something into it. */

import type { ChatResponse, SayBody, SayResponse } from '../contract'
import type { Request } from './core'

export interface ChatApi {
  chat(slug: string, roomId?: string | null, limit?: number): Promise<ChatResponse>
  say(slug: string, message: SayBody): Promise<SayResponse>
}

export function chatApi(request: Request): ChatApi {
  return {
    chat: (slug, roomId, limit) =>
      request<ChatResponse>(`/spaces/${encodeURIComponent(slug)}/chat`, {
        query: { roomId, limit },
      }),
    say: (slug, message) =>
      request<SayResponse>(`/spaces/${encodeURIComponent(slug)}/chat`, {
        method: 'POST',
        body: message,
      }),
  }
}
