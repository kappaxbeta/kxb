/**
 * Making a world of the space's own, empty or laid from a catalogue ground.
 *
 * The phone's world tool: a name, and optionally which `BattleGround` to lay
 * into it (see `./battles.ts`). The new world is one of the space's
 * battlefields, so it is offered under "yours" when a match is summoned, and
 * it opens in the app's world screen to be built on. Owner or admin, as on
 * the web.
 */

import { z } from 'zod'

export const WORLD_NAME_MAX = 60

export const newWorldSchema = z.object({
  name: z.string().trim().min(1).max(WORLD_NAME_MAX),
  /** A `BattleGround.id` to lay in it, or null for empty ground. */
  groundId: z.string().regex(/^[a-z0-9-]{1,40}$/).nullable(),
})

export type NewWorld = z.infer<typeof newWorldSchema>

export interface NewWorldResponse {
  worldId: string
}

/** One world the community published, as the phone's world loader lists it. */
export interface CommunityWorld {
  id: string
  name: string
  /** The space that published it, when it says. */
  spaceName: string | null
  blocks: number
  /** This server takes a report about it. Absent on one that does not yet. */
  reportable?: boolean
}

/** `GET /spaces/:slug/grounds?q=` - the community's worlds, most used first, twelve at most. */
export interface CommunityWorldsResponse {
  worlds: CommunityWorld[]
}
