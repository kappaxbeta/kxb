import { worldSet } from '@/domain/scenes/actions'
import type { BlockSpec } from '@/domain/studio/scene'

/**
 * The worlds scenes stand in, fetched once per world, per tab.
 *
 * The blocks come from a server action, and the promise is cached here by world
 * id. Three things want the same set at once - the viewport, the recorder's
 * second canvas, a shot whose still-link was just opened - and each of them
 * re-renders constantly. Without the cache that is a round trip per render.
 *
 * Suspense does the waiting: `use` on the cached promise suspends the same
 * boundary the glTFs already suspend, so `onReady` in the stage keeps meaning
 * "everything has arrived" and the export button keeps waiting for the truth.
 *
 * Apart from `./world-set`, which draws them, because a picker that only wants
 * to put something in the cache should not bring three.js with it.
 */

/** What a set resolved to. An unreadable world is an empty set, never a throw. */
interface Resolved {
  blocks: BlockSpec[]
  /** The world's name, for a panel that wants to say what is standing there. */
  name: string | null
  /** Blocks that did not fit under the set cap. */
  dropped: number
  /** Placements that were furniture rather than blocks. */
  props: number
}

const EMPTY: Resolved = { blocks: [], name: null, dropped: 0, props: 0 }

const cache = new Map<string, Promise<Resolved>>()

/**
 * The set for a world, as a promise that is only made once.
 *
 * Never rejects. A world that was deleted, or made private after a scene was
 * saved against it, resolves to no blocks - the scene then draws without its
 * backdrop, which is a scene missing its set rather than a page showing an
 * error boundary to somebody who only wanted to watch eight seconds of animals.
 */
export function setBlocks(worldId: string): Promise<Resolved> {
  const held = cache.get(worldId)
  if (held) return held

  const pending = worldSet(worldId)
    .then((result) =>
      result.ok
        ? { blocks: result.blocks, name: result.name, dropped: result.dropped, props: result.props }
        : EMPTY,
    )
    .catch(() => EMPTY)

  cache.set(worldId, pending)
  return pending
}

/**
 * A set that has already been fetched, put in the cache before anything asks.
 *
 * The picker has just been handed every block in the world by the action it
 * called to build its summary. Without this the editor would suspend and fetch
 * the identical list a second time, so the world you just chose would appear a
 * beat after the note saying it had.
 */
export function primeSet(worldId: string, resolved: Resolved): void {
  cache.set(worldId, Promise.resolve(resolved))
}

/** How far the set reaches from the origin, for the shadow camera. */
export function setReach(blocks: BlockSpec[]): number {
  let reach = 0
  for (const block of blocks) {
    reach = Math.max(reach, Math.abs(block.x), Math.abs(block.z))
  }
  return reach
}
