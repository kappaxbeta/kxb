/** Rooms: the places in a space, one of them, and opening one. */

import { z } from 'zod'
import { ROOM_VISIBILITIES, type RoomMode, type RoomVisibility } from './common'

export interface RoomSummary {
  id: string
  name: string
  slug: string
  visibility: RoomVisibility
  mode: RoomMode
  /** Heads in there right now, from the same twenty-second window the web rail uses. */
  heads: number
  /** The caption it is listed under, or null. */
  group: string | null
  icon: string | null
  tint: string | null
  /**
   * Is this room a level rather than a place?
   *
   * A boolean rather than the `xpRef` itself: the phone cannot run an XP, so
   * the only true thing it can say about one is that it exists and is not
   * somewhere this app can take you.
   */
  isLevel: boolean
  createdAt: string
}

/**
 * One room, in the doorway.
 *
 * Everything `RoomSummary` has plus the two facts that only matter when you are
 * deciding whether to go in: the cap in force and whether the door is shut. Both
 * are the server's answers rather than a comparison a client could make - the
 * cap can come from the room, the space or an event, and the resolution has one
 * authority.
 */
export interface RoomDetail extends RoomSummary {
  /** The ceiling, or null for no cap in force. Not the same as a cap of zero. */
  cap: number | null
  /** The door's own answer to "can anybody else get in". */
  full: boolean
  /**
   * The room's level, when it is one this phone can run - a p5 sketch. Null
   * for a world level, whose only honest rendering here is a sentence. The
   * server resolves the kind; the ref never travels for what a phone cannot
   * honour.
   */
  sketchRef?: string | null
  /**
   * When the current round began, or null when the room takes newcomers.
   *
   * Only ever set on a room that is a level. Sent as the stamp rather than as a
   * boolean so the app can say *when* - "started eight minutes ago" is the
   * difference between a closed door and a wait.
   */
  roundStartedAt: string | null
}

export interface RoomResponse {
  room: RoomDetail
}

/** A group's name. The web's own limit, so a name that fits here fits there. */
export const ROOM_GROUP_MAX = 24

export const roomGroupNameSchema = z
  .string()
  .trim()
  .min(1, 'Give the group a name')
  .max(ROOM_GROUP_MAX, 'That name is too long')

/**
 * One change to a whole group: a new name, or `to: null` to delete it.
 *
 * A group is a caption its rooms share and nothing more, so this is the same
 * change made to every room under it. Deleting one leaves its rooms where they
 * are, in no group. Renaming one to a name already in use joins the two.
 */
export const roomGroupEditSchema = z.object({
  group: z.string().trim().min(1),
  to: roomGroupNameSchema.nullable(),
})

export type RoomGroupEdit = z.infer<typeof roomGroupEditSchema>

/**
 * A new group, made of the rooms that go in it.
 *
 * At least one, because a group is only the name its rooms share: one with
 * nothing in it would be nowhere to be seen. A name already in use adds to that
 * group.
 */
export const newRoomGroupSchema = z.object({
  group: roomGroupNameSchema,
  rooms: z.array(z.string().uuid()).min(1, 'Pick a room for the group').max(100),
})

export type NewRoomGroup = z.infer<typeof newRoomGroupSchema>

/**
 * One change to a room's look, name or group, from the phone's room settings and
 * its menu - the web rail's rename, icon picker, colour row and group field.
 * Owner or admin, as there. `null` clears an icon or a colour back to the
 * default, and takes a room out of its group.
 */
export const roomEditSchema = z.union([
  z.object({ name: z.string().trim().min(1, 'Give the room a name').max(60, 'That name is too long') }),
  z.object({ icon: z.string().max(40).nullable() }),
  z.object({ tint: z.string().max(40).nullable() }),
  z.object({ group: roomGroupNameSchema.nullable() }),
])

export type RoomEdit = z.infer<typeof roomEditSchema>

/**
 * Opening a room.
 *
 * The visibility is the room's *listing*, not a lock: an unlisted room is still
 * reachable by anybody in the space who has its link, which is why the app says
 * "unlisted" rather than "private".
 */
export const newRoomSchema = z.object({
  name: z.string().trim().min(1, 'Give the room a name').max(60, 'That name is too long'),
  visibility: z.enum(ROOM_VISIBILITIES).default('open'),
})

export type NewRoom = z.infer<typeof newRoomSchema>

/**
 * The lounge, which is a room to a person and is not one in the database.
 *
 * Every message said outside a room carries a null `roomId`, and the web app
 * spells that null in five places. The app spells it once, here, and sends
 * `null` on the wire.
 */
export const LOUNGE_ROOM_ID = null

/** How many of one kind of room a space holds, and the most it may. Null is no limit. */
export interface RoomAllowance {
  held: number
  max: number | null
}

export interface RoomsResponse {
  /** Heads in the lounge itself, which is not in `rooms` because it is not one. */
  loungeHeads: number
  rooms: RoomSummary[]
  /**
   * What the space may still open: rooms, and rooms that are levels, counted
   * apart as the web counts them. Only for whoever may open one - an owner or an
   * admin - and absent from an older server.
   */
  allowance?: { rooms: RoomAllowance; levels: RoomAllowance }
}
