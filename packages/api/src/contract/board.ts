/** The board: a space's front page of notices - the web dashboard's pinwall. */

import { z } from 'zod'

/**
 * One notice, as a phone draws it.
 *
 * The web's `BoardPostView` minus what a phone cannot open: a pinned scene is
 * named (so the card can say there is one) but not carried, because playing
 * it is the studio's job. A reaction is an emote id and a count - the ids are
 * tiles on the shared sheet (`EMOTE_SHEET`), 13 wide - plus whether one of
 * them is yours, which is what makes the chip a toggle.
 */
export interface BoardPost {
  id: string
  body: string
  pinned: boolean
  author: { name: string; avatar: string } | null
  createdAt: string
  edited: boolean
  /** A path on the service, `/api/uploads/<slug>`, or null. */
  image: string | null
  /** The pinned scene's name, if one is attached. */
  scene: string | null
  reactions: { emote: number; count: number; mine: boolean }[]
  mine: boolean
}

export interface BoardResponse {
  posts: BoardPost[]
  /**
   * May this account publish a plain notice? Owners and admins, in a space
   * that is writable - the same check the web's composer is hidden behind.
   * The route asks again on every post; this flag only draws the composer.
   */
  canPost: boolean
  /** May it react? Anyone who can write here, guests at an event included. */
  canReact: boolean
}

export const newPostSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Write something first')
    .max(2000, 'A notice cannot exceed 2000 characters'),
  pinned: z.boolean().optional(),
})

export type NewPost = z.infer<typeof newPostSchema>

/** The sheet the reaction tiles are cut from, and its grid. */
export const EMOTE_SHEET = '/xo/emotes48.png'
export const EMOTE_TILE = 48
export const EMOTE_COLUMNS = 13
export const EMOTE_COUNT = 91
