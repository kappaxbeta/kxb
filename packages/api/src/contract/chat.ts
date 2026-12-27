/** The conversation: one room's scrollback, and saying something into it. */

import { z } from 'zod'

export interface ChatMessage {
  id: string
  body: string
  /** Null once the account behind a line is gone. The line stays; the link does not. */
  authorId: string | null
  authorName: string
  createdAt: string
}

/**
 * The cap the app enforces in its own text field, so the counter under it can
 * count down without asking the server what the limit is.
 *
 * A copy of `MAX_MESSAGE_LENGTH` in `src/domain/chat/events.ts`, which stays
 * authoritative: the command schema checks it again, the database column checks
 * it after that, and this number's only job is to stop a keyboard before it
 * gets to a refusal.
 */
export const MAX_MESSAGE_LENGTH = 400

/** The default scrollback, matching `CHAT_HISTORY_LIMIT`. */
export const CHAT_HISTORY_LIMIT = 100

/**
 * Asking for a conversation.
 *
 * `roomId` is nullable rather than optional in the *query*, because a query
 * string cannot carry null - the app omits the parameter for the lounge, and
 * the route reads an absent parameter as the lounge. That asymmetry with the
 * POST body below is on purpose: a body can carry null and should, so that a
 * client which forgot to set the field sends `null` rather than a string that
 * happens to read `"null"`.
 */
export const chatQuerySchema = z.object({
  roomId: z.string().uuid().nullish(),
  limit: z.coerce.number().int().min(1).max(CHAT_HISTORY_LIMIT).optional(),
})

export type ChatQuery = z.infer<typeof chatQuerySchema>

export const sayBodySchema = z.object({
  body: z.string().min(1).max(MAX_MESSAGE_LENGTH),
  /** Absent and null both mean the lounge. See `LOUNGE_ROOM_ID`. */
  roomId: z.string().uuid().nullish(),
})

export type SayBody = z.infer<typeof sayBodySchema>

export interface SaidMessage {
  id: string
  authorName: string
  createdAt: string
}

export interface ChatResponse {
  /** Oldest first, which is the order a panel draws top to bottom. */
  messages: ChatMessage[]
}

export interface SayResponse {
  message: SaidMessage
}
