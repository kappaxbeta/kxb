import { spotFor } from '@/app/world/lounge/_sim/carry'
import { blockKey } from '@/domain/lounge/events'

/** How far ahead a summoned thing lands - the web scene's `REACH_AHEAD`. */
const REACH_AHEAD = 3

/**
 * Where a thing summoned from a phone stands: the web's `spotFor`, asked on the
 * server.
 *
 * The web asks it in the scene, which knows every block and has measured every
 * model it drew. A phone's page has neither to hand in the shape `spotFor`
 * wants, and a second copy of the search in page script is a copy that drifts -
 * so the phone says where it stands and this looks at the blocks as they are.
 *
 * What the server cannot do is measure a model, so a thing already standing
 * takes its own cell and the one above it, whatever its size. That keeps two
 * summons from landing inside each other, which is the case that matters; a
 * long bench may still overlap its neighbour by a cell.
 */
export function summonSpot(
  from: { x: number; y: number; z: number },
  yaw: number,
  blocks: readonly { x: number; y: number; z: number }[],
  things: readonly { x: number; y: number; z: number }[],
): { x: number; y: number; z: number } | null {
  const solid = new Set(blocks.map((block) => blockKey(block.x, block.y, block.z)))
  const taken = new Set(
    things.flatMap((thing) => {
      // A nudged thing stands between cells; it is drawn in the middle of this one.
      const x = Math.floor(thing.x + 0.5)
      const y = Math.floor(thing.y)
      const z = Math.floor(thing.z + 0.5)
      return [blockKey(x, y, z), blockKey(x, y + 1, z)]
    }),
  )
  const free = (key: string) => !solid.has(key) && !taken.has(key)

  return spotFor(from, { x: Math.sin(yaw), z: Math.cos(yaw) }, REACH_AHEAD, solid, (x, y, z) =>
    // The cell it stands in and the one its head is in, as the web asks.
    free(blockKey(x, y, z)) && free(blockKey(x, y + 1, z)),
  )
}
