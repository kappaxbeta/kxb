/**
 * A world somebody can choose as a set, as a picker draws it.
 *
 * A type on its own, and client-safe, because both sides need it: the list is
 * read in `./pickable-worlds.ts`, which is `server-only`, and drawn by a client
 * component in three different surfaces.
 */
export interface PickableWorld {
  id: string
  name: string
  /** How many blocks stand in it, or null where counting would cost a query. */
  blocks: number | null
  /** A still of the world, as a data URL, or null for a placeholder. */
  poster: string | null
  /** 'platform' is the kxb.team team's own; 'space' is a workspace's. */
  origin: 'platform' | 'space'
  spaceName: string | null
  shelf: WorldShelf
}

/**
 * Where a world is found, which is how somebody looks for one.
 *
 * - `space`: this space's own lounge, rooms, arenas and built worlds.
 * - `builtin`: the grounds every space starts with - see `./ground-sets.ts`.
 * - `community`: everything anybody has published.
 */
export type WorldShelf = 'space' | 'builtin' | 'community'

export const WORLD_SHELVES: readonly { id: WorldShelf; label: string }[] = [
  { id: 'space', label: 'This space' },
  { id: 'builtin', label: 'Ready-made' },
  { id: 'community', label: 'Everybody’s' },
]
