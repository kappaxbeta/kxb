/** Your two bodies - the peep and the XP body - and putting one on. */

import { z } from 'zod'

/**
 * One thing you can be, with both of its pictures.
 *
 * `shot` is a rendered still and belongs in an `<Image>`; `file` is a `.glb`
 * and belongs in a renderer and nowhere else. Sending both, named for what they
 * are, is how a client stops having to know that a GLB in an image tag draws
 * nothing at all - which is a bug the web app shipped once.
 *
 * Both are absolute paths from the app's origin rather than full URLs, so a
 * response cached on a phone cannot pin it to the host that answered.
 */
export interface LookOption {
  /** The catalogue id: `penguin` for a peep, `adventurers/Knight` for a skin. */
  model: string
  /** A picture of it. */
  shot: string
  /** The model itself. */
  file: string
}

export interface SkinOption extends LookOption {
  name: string
  tier: 'skin' | 'super'
  /** Wearing one you do not own is refused by the database, not by the app. */
  owned: boolean
  /**
   * What it costs in bucks - 1 for a skin, 2 for a super skin, 0 for one that
   * is free to take. Spent through `POST /me/bucks/spend`; the price here is
   * for drawing the button, and the server reads its own.
   */
  cost: number
}

export interface LooksResponse {
  /** Every animal. Always available - a peep is not something you buy. */
  peeps: LookOption[]
  /** The animal currently chosen. Never null: everybody starts as one. */
  peep: string
  /** Is the skin shop open at all? A closed shop still lists what you own. */
  shopOpen: boolean
  /**
   * What is in the wallet right now. The phone adds to it only through a
   * store purchase the server confirmed - see `contract/bucks.ts`.
   */
  bucks: number
  skins: SkinOption[]
  /** The XP body being worn, or null for the dummy. */
  skin: string | null
  /**
   * Does a world draw the XP body rather than the peep? A mode, not a costume,
   * and the *only* control over which body is seen.
   *
   * There used to be an `asDummy` beside it - a mannequin worn by the peep -
   * and it was the same question asked twice, kept alive only because this
   * switch was refused to anybody with no skin equipped. It is not any more:
   * `skin: null` is the dummy, so `inLounge` with nothing on is how somebody
   * who owns nothing stands in it.
   */
  inLounge: boolean
}

/** Putting one on. Three writes, because there are three questions. */
export const wearSchema = z.discriminatedUnion('wear', [
  z.object({ wear: z.literal('peep'), model: z.string().min(1).max(64) }),
  z.object({ wear: z.literal('skin'), model: z.string().min(1).max(128).nullable() }),
  z.object({ wear: z.literal('lounge'), on: z.boolean() }),
])

export type WearBody = z.infer<typeof wearSchema>
