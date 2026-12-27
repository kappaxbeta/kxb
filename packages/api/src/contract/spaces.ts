/** Spaces: the list, one of them, and starting a new one. */

import { z } from 'zod'
import type { Role, RoomMode, Tier } from './common'

export interface SpaceSummary {
  id: string
  slug: string
  name: string
  archived: boolean
  role: Role
  tier: Tier
}

/**
 * Starting one.
 *
 * The rules are copied from `createTenantSchema` and are deliberately the
 * *lenient* half: this is here so a phone can say "that URL will not work"
 * without a round trip, and the command schema on the server is what actually
 * decides. A slug that passes here and is refused there is a message, not a
 * crash; a slug that fails here never leaves the handset.
 */
export const newSpaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Give the space a name')
    .max(80, 'That name is too long'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, 'The URL needs at least two characters')
    .max(40, 'That URL is too long')
    // The message matters more than the pattern here: this is the one refusal
    // somebody sees while typing, and a raw regex in a sentence is not an
    // instruction. Same wording as the web's `slugSchema`.
    .regex(
      /^[a-z0-9][a-z0-9-]*[a-z0-9]$/,
      'Use lowercase letters, numbers and hyphens (not at the start or end)',
    ),
  /**
   * The price the person was shown and pressed a button under, from
   * `SpacesResponse.next`. Left out when none was shown: the server then answers
   * a space that costs something with its price, and a second press is the yes.
   */
  bucks: z.number().int().min(1).max(50).optional(),
})

export type NewSpace = z.infer<typeof newSpaceSchema>

/**
 * A name, turned into a URL somebody can be offered.
 *
 * On the wire package rather than in the app, because the server's schema is
 * next to it: the two have to agree about what a legal slug is, and the way to
 * keep them agreeing is for them to be readable in one file. Lowercases, keeps
 * letters, digits and hyphens, collapses runs, and trims the hyphens off both
 * ends - which is exactly the shape the regex above demands.
 *
 * Returns an empty string when there is nothing usable left (a name in a script
 * with no ASCII in it, say). The caller shows that as "pick a URL" rather than
 * offering one, because a suggestion of `--` helps nobody.
 */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    // Dropped rather than turned into a hyphen: "Jane's space" is `janes-space`.
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
    .replace(/-$/, '')
}

/**
 * One space, with the answers a screen needs before it draws anything.
 *
 * `canWrite` and `writeBlockedReason` are resolved on the server rather than
 * handed over as their inputs, because they are the app's own gates - archived,
 * billing, guest - and re-deriving them on a phone is how a client comes to
 * believe it may post into a space the database will refuse. The phone renders
 * the sentence; the server decides it.
 */
export interface SpaceView extends SpaceSummary {
  /** Is there a conversation here at all - our flag and their switch, resolved. */
  chat: boolean
  /** May this account write here right now? */
  canWrite: boolean
  /** Why not, in a sentence a person can read, or null when they can. */
  writeBlockedReason: string | null
  /** Building or sparring. The space's own default, not a room's. */
  lounge: RoomMode
  /**
   * The event this space is, or null - which is what almost every space is.
   *
   * Three fields out of a record with twenty, and the three a phone can act on:
   * when the doors open, when they shut, and the line the host wrote to put
   * over them. The rest of `EventView` is the console's business.
   */
  event: { headline: string | null; opensAt: string; closesAt: string } | null
  /**
   * The optional doors, resolved from flags and tier exactly where the web
   * resolves them - and optional twice over. Absent from an older server reads
   * the same as closed, so a v1 app never has to learn a third state; and a
   * door the phone does not draw is better than one that opens onto a
   * refusal, so a space that cannot use a feature simply does not mention it.
   */
  /** The studio - this space makes scenes. */
  studio?: boolean
  /** The cafe and the house - this space plays the homestead. */
  homestead?: boolean
  /** The thingiverse - things stand in this lounge. */
  things?: boolean
  /**
   * The Thingiverse's own page, opened as the web page (`contract/web-studio.ts`).
   *
   * Not `browse` or `things`, though it is both of those and nothing more: an
   * older server sends those two and refuses `page: 'thingiverse'`, so an app
   * going by them would draw a row that opens onto a refusal.
   */
  thingiversePage?: boolean
  /** The arcade - this space may play levels: its magazine and the store. */
  arcade?: boolean
  /** The workbench - the magazine, the store, and this account's projects. */
  browse?: boolean
  /** The battle lobby - summon a match, play one. Opened as the web page. */
  battle?: boolean
  /**
   * The glitch room option is on: a peer on a bad link is drawn tearing and
   * hue-shifted. Owners and admins switch it in the room settings.
   */
  glitch?: boolean
  /**
   * Plain members may hand out visitor links too (`member_invites`). Owners and
   * admins always may. Switched in the space's settings.
   */
  memberInvites?: boolean
  /**
   * May *this reader* hand out visitor links here: owner, admin, or a member
   * where `memberInvites` is on. What draws the world's Invite tab.
   */
  canInvite?: boolean
}

/**
 * A change to a space's own switches or its name, from the phone's settings.
 * Owner or admin. Any of the fields: `glitch` from the room settings, `name`
 * and `memberInvites` from the space's own settings.
 */
export const spaceSettingsSchema = z
  .object({
    glitch: z.boolean().optional(),
    name: z.string().trim().min(1).max(80).optional(),
    memberInvites: z.boolean().optional(),
  })
  .refine(
    (edit) => edit.glitch !== undefined || edit.name !== undefined || edit.memberInvites !== undefined,
    'Nothing to change',
  )
export type SpaceSettings = z.infer<typeof spaceSettingsSchema>

/**
 * What this account's next space costs: the first one nothing, every one after
 * it the same small number of bucks, once. `held` is what is in the wallet.
 * `closed` is an operator having taken extra spaces off sale.
 */
export type NextSpaceView =
  | { kind: 'free' }
  | { kind: 'costs'; bucks: number; held: number }
  | { kind: 'closed' }

export interface SpacesResponse {
  spaces: SpaceSummary[]
  /** Absent for a visitor, who cannot own a space, and from an older server. */
  next?: NextSpaceView
}

export interface SpaceResponse {
  space: SpaceView
}
