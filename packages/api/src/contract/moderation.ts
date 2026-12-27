/** Reporting a message, a pinwall post, a space, a world or a blueprint, and blocking somebody - from the phone. */

import { z } from 'zod'

/**
 * ---------------------------------------------------------------------------
 * Why these three, together
 * ---------------------------------------------------------------------------
 * An app with user-generated content and chat needs, before a store lets it
 * in, a way to report what somebody said or made and a way to stop hearing
 * somebody (App Store 1.2). The web had all three already; these are the same
 * three, through the bearer door, running the same rules (`report-message.ts`,
 * `space-reports.ts`, `blocks/write.ts` on the server).
 *
 * Nobody reported is ever told who reported them, and a block is never
 * announced to the person blocked - it is about what you see, not about them.
 */

/** `POST /spaces/:slug/chat/report`. */
export const messageReportBodySchema = z.object({
  messageId: z.string().uuid(),
  reason: z.string().trim().min(4).max(500),
})
export type MessageReportBody = z.infer<typeof messageReportBodySchema>

/**
 * `POST /spaces/:slug/board/:id/report` - a notice on the pinwall. The same
 * reasons as a chat message (`MESSAGE_REPORT_REASONS`), sent as the text; the
 * server copies the notice's words into the report, so an edit afterwards
 * does not change what a moderator reads (`report-post.ts`).
 */
export const postReportBodySchema = z.object({
  reason: z.string().trim().min(4).max(500),
})
export type PostReportBody = z.infer<typeof postReportBodySchema>

/**
 * The reasons a phone offers for a chat message. Plain sentences, sent as the
 * report's reason text: the web's own form is free text with a four-character
 * floor, and each of these clears it.
 */
export const MESSAGE_REPORT_REASONS = [
  'Harassment or bullying',
  'Hate or abuse',
  'Sexual or explicit',
  'Spam or scam',
] as const

/** The reasons a space can be reported for - the server's list, by id. */
export const SPACE_REPORT_REASONS = [
  { id: 'offensive', label: 'Offensive or explicit content' },
  { id: 'harassment', label: 'Harassment or hate' },
  { id: 'spam', label: 'Spam or scam' },
  { id: 'other', label: 'Something else' },
] as const

/** `POST /spaces/:slug/report` - the lobby, its rooms, its name. */
export const spaceReportBodySchema = z.object({
  reason: z.enum(['offensive', 'harassment', 'spam', 'other']),
  note: z.string().trim().max(500).optional(),
  /** The room that was open, if there was one: somewhere for an admin to look first. */
  roomId: z.string().uuid().nullish(),
})
export type SpaceReportBody = z.infer<typeof spaceReportBodySchema>

/**
 * What can be wrong with a community world - the web's list, by id
 * (`src/domain/worlds/reports.ts`). Mostly things its builder can fix, which end
 * as a label on the world; `offensive` goes to a human instead.
 */
export const WORLD_REPORT_REASONS = [
  { id: 'blocked-finish', label: 'The finish line is blocked' },
  { id: 'unreachable-goal', label: 'A goal cannot be reached' },
  { id: 'bad-spawn', label: 'People arrive in a bad place' },
  { id: 'impossible-jump', label: 'A jump is impossible' },
  { id: 'empty', label: 'There is nothing here' },
  { id: 'not-as-described', label: 'It is not what it says it is' },
  { id: 'offensive', label: 'Something in it should not be here' },
] as const
export type WorldReportReasonId = (typeof WORLD_REPORT_REASONS)[number]['id']

/** `POST /spaces/:slug/grounds/:id/report` - a community world. A second report replaces the first. */
export const worldReportBodySchema = z.object({
  reason: z.string().min(1).max(40),
})
export type WorldReportBody = z.infer<typeof worldReportBodySchema>

/**
 * `POST /spaces/:slug/things/:id/report` - a blueprint somebody else drew. One of
 * `MESSAGE_REPORT_REASONS`, sent as the text; the server looks up its name and
 * whether it is a vehicle.
 */
export const blueprintReportBodySchema = z.object({
  reason: z.string().trim().min(10).max(600),
})
export type BlueprintReportBody = z.infer<typeof blueprintReportBodySchema>

/** `POST` / `DELETE /me/blocks`. */
export const blockBodySchema = z.object({ userId: z.string().uuid() })
export type BlockBody = z.infer<typeof blockBodySchema>

/** `GET /me/blocks` - everybody you have blocked, newest first. */
export interface BlockedResponse {
  blocked: { userId: string; name: string }[]
}
