import type { TowerKind } from '../sim'

/** What the screens want drawn over the night: nothing in here changes it. */
export type Show = {
  /** The cover is up: nobody plays, the camera drifts, there are no rings and no bars. */
  cruise: boolean
  /** A tower in hand, and the tile it is over. */
  tool: TowerKind | null
  tile: { x: number; y: number; fits: boolean } | null
  /** The tower whose card is open. */
  chosen: number | null
  /** The gate the sender sends to, or -1 when nobody here sends. */
  gate: 0 | 1 | -1
  /** The plug is in hand: every tower is a target. */
  aiming: boolean
}
export const NOTHING: Show = { cruise: true, tool: null, tile: null, chosen: null, gate: -1, aiming: false }
