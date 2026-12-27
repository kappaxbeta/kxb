/**
 * Couch blocks, as the seat code wants to see them.
 *
 * Everything about sitting - the prompt, which seat is free, where the body is
 * pinned, which way it faces, the clips - was written against `ThingView`, and
 * it is all arithmetic on four fields of one: where it stands, its facing, its
 * scale and its blueprint's `use`. A couch block has every one of those, so it
 * is handed over as a thing rather than taught to a second code path.
 *
 * These are never drawn as things (the block already is), never written
 * anywhere, and never in the list the rest of the thingiverse reads: they go to
 * <Usables> and to the hook's seat lookups only. Their ids are `block:` ids,
 * which no thing's row can have, so a verb that only things have - carry, take,
 * claim - finds nothing to act on. See `isSeatBlockId`.
 */

import { seatBlock, seatBlockId } from '@/domain/lounge/seat-blocks'
import { freshSpec } from '@/domain/thingiverse/blueprint'
import type { ThingView } from '@/domain/thingiverse/queries'

/**
 * Every couch block in `blocks`, as a thing.
 *
 * Takes anything with `values()` - the lounge's block map, or the phone
 * route's flat list - since both are only walked once, in whatever order.
 */
export function seatThings(
  blocks: { values(): Iterable<{ x: number; y: number; z: number; model: string }> },
  name: (model: string) => string,
): ThingView[] {
  const out: ThingView[] = []

  for (const block of blocks.values()) {
    const seat = seatBlock(block.model)
    if (!seat) continue

    const id = seatBlockId(block)
    out.push({
      id,
      blueprintId: '',
      x: block.x,
      y: block.y,
      z: block.z,
      facing: seat.facing,
      scale: 1,
      tuning: {},
      placedBy: null,
      keep: true,
      blueprint: {
        id: '',
        name: name(block.model),
        spec: { ...freshSpec(seat.model), use: seat.use },
        ownerId: '',
        visibility: 'public',
        mine: false,
      },
    })
  }

  return out
}
