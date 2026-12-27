/**
 * The arcade: the levels this space can play, on two shelves.
 *
 * The **magazine** is what the space took in, the **store** is everything else
 * it could - the two halves of the web's `readShelf`, which is also what the
 * web's battle wizard picks a level from. So the app has one read for both the
 * Arcade screen and the "which level" step of summoning a match, and the two
 * cannot list different things.
 *
 * Not `browse.ts`, though that has a magazine and a store too. That one is the
 * workbench: it carries an account's projects, is gated on being allowed to
 * have any, and its rows are names. This one is for playing.
 */

import { z } from 'zod'

export interface ArcadeLevel {
  /** What a match is started on, and what taking it in names. */
  ref: string
  /**
   * What the magazine holds for it, or null when it is in the store.
   *
   * Not always `ref`: a project saved since it was taken in plays at its newer
   * version. Putting it back has to name this one.
   */
  shelvedAs: string | null
  name: string
  blurb: string | null
  /**
   * Its picture, as a path on the service, or null. A draft's is only served to
   * a signed-in browser, so be ready to draw the placeholder instead.
   */
  cover: string | null
  source: 'builtin' | 'space' | 'store'
  /** Nothing published stands behind it - it may be half a level. */
  draft: boolean
  /** Can a match be fought in it? A café is a place and has no sides. */
  battle: boolean
  /** Can one person play it alone, right now? Opens the `play` page - see `web-studio.ts`. */
  solo: boolean
  /**
   * May it stand as a room? A level its author set to battles only may not.
   * Absent from an older server, which reads as no.
   */
  keepable?: boolean
  /** The room in this space that already is this level, or null. */
  room?: { id: string; slug: string } | null
  /** How many it is for, or null when the level is gone. */
  players: { min: number; max: number } | null
  /** The level's own target and clock (seconds); null is "none". */
  scoreLimit: number | null
  timeLimit: number | null
}

export interface ArcadeResponse {
  /** On this space's shelf, newest first. */
  magazine: ArcadeLevel[]
  /** Everything else it could take in. */
  store: ArcadeLevel[]
  /** The store has more than this - ask again with the next `page`. */
  more: boolean
  /** Why this person may not move levels, in a sentence, or null when they may. */
  cannotMove: string | null
  /** Are matches switched on here at all? */
  battles: boolean
  /** May this person open rooms here? An owner's or an admin's, as on the web. */
  mayOpenRooms?: boolean
}

/**
 * Move a level: `take` puts a store level in the magazine, `return` puts it
 * back. `ref` is the level's `ref` for the first and its `shelvedAs` for the
 * second.
 */
export const arcadeMoveSchema = z.object({
  move: z.enum(['take', 'return']),
  ref: z.string().trim().min(1).max(200),
})

export type ArcadeMove = z.infer<typeof arcadeMoveSchema>

/**
 * Open a room that is this level. Named after the level unless `name` says
 * otherwise, and as big as the level is.
 *
 * Its own request rather than a field on opening an ordinary room: a server too
 * old to know the field would drop it and open an empty room instead.
 */
export const arcadeRoomSchema = z.object({
  ref: z.string().trim().min(1).max(200),
  name: z.string().trim().max(60, 'That name is too long').optional(),
})

export type ArcadeRoom = z.infer<typeof arcadeRoomSchema>
