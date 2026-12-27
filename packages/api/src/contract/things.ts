import { z } from 'zod'

/**
 * The things standing in the lounge, and the shelf of blueprints they came
 * from.
 *
 * What a phone can carry is the *state* - what exists, where, who placed it,
 * and what it is flagged to be able to do - not the machines' live behaviour.
 * A driven thing's phase, a fight's damage numbers, a craft station's queue:
 * those are broadcast peer-to-peer four times a second between clients in the
 * same room (see the blueprint-machine note) and never touch a table the
 * server could answer a phone from. So this wire is a snapshot for a list
 * screen and a shelf to summon from, not a way to watch the lounge play.
 */

export interface ThingSummary {
  id: string
  /** The blueprint's name - what a person calls it. */
  name: string
  /** Whole cells in the lounge. */
  x: number
  z: number
  scale: number
  /** Display name of who placed it, or null when nobody is on record. */
  placedBy: string | null
  /** Survives the nightly sweep. */
  keep: boolean
  /** What the blueprint can do, as flags a row can badge. */
  drives: boolean
  fights: boolean
  crafts: boolean
  usable: boolean
}

export interface BlueprintSummary {
  id: string
  name: string
  tags: string[]
  visibility: 'private' | 'public'
  /** Drawn by this account. */
  mine: boolean
  /** Coins to summon one, or null when it is free. */
  price: number | null
  /** Its picture, a path on this service. Optional: an older server sends none. */
  thumb?: string
  /** Somebody else drew it, and this server takes a report about it. */
  reportable?: boolean
}

export interface ThingsResponse {
  /** Standing in the lounge right now. */
  things: ThingSummary[]
  /** The shelf: what could be summoned. */
  blueprints: BlueprintSummary[]
}

/**
 * Stand one off the shelf in front of whoever asked - `POST` on a world's
 * `things`, offered where `WorldView.canSummon` says so.
 *
 * Where somebody *is* rather than where the thing goes: the server finds the
 * free cell with the web's own `spotFor`, against the blocks as they are now,
 * so a phone never has to know what is solid.
 */
export const summonSchema = z.object({
  blueprintId: z.uuid(),
  /** The body, as it walks: eye height, in world units. */
  from: z.object({ x: z.number(), y: z.number(), z: z.number() }),
  /** Which way it faces - the yaw every pose on the wire carries. */
  yaw: z.number(),
  /** False for a loan, which whoever summoned it takes away when they leave. */
  keep: z.boolean(),
})

export type Summon = z.infer<typeof summonSchema>

/**
 * Move, turn or resize one that stands - `PATCH` on it. Only where the world
 * may be built in. Whatever is left out stays as it is.
 */
export const placeThingSchema = z.object({
  /** The cell's corner, on a tenth of a cell. All three or none. */
  at: z.object({ x: z.number(), y: z.number(), z: z.number() }).optional(),
  /** Quarter turns. */
  facing: z.number().int().optional(),
  scale: z.number().optional(),
})

export type PlaceThing = z.infer<typeof placeThingSchema>

/** The thing as it stands now, for the `things:` channel - see `SummonResponse.row`. */
export interface PlaceThingResponse {
  row: unknown
}

export interface SummonResponse {
  id: string
  /**
   * The thing as the web's rooms tell each other about it, to put on the
   * `things:` channel word for word. Opaque here on purpose: it is the web's
   * own row, and a phone draws from the world it reads back instead.
   */
  row: unknown
}
