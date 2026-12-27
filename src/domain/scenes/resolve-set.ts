import 'server-only'
import { listLoungeBlocks } from '@/domain/lounge/queries'
import { groundOfSet, groundSetBlocks } from '@/domain/scenes/ground-sets'
import {
  blocksFromPlacements,
  blocksFromWorld,
  type ImportedWorld,
  SET_BLOCK_CAP,
} from '@/domain/scenes/world-import'
import { findWorld } from '@/domain/worlds/queries'
import type { Client } from '@/es/store'

export interface ResolvedSet extends ImportedWorld {
  name: string
}

/**
 * The world a set id names, whichever of the three kinds it is.
 *
 * One function because the id is all a scene keeps, and it is resolved in two
 * places - the web's `worldSet` and the phone's scene document - which used to
 * each ask for a published world and nothing else.
 *
 * Asked in the order that costs least: a ready-made ground is a lookup in
 * memory, a published world is one row, and a place people stand in is a row
 * and then all its blocks.
 *
 * Everything is read through the caller's own client, so the policies decide.
 * A set that is one of a space's rooms is therefore only there for that space:
 * a scene shared publicly draws without it, exactly as it does for a world
 * that was never published.
 */
export async function resolveSet(supabase: Client, id: string): Promise<ResolvedSet | null> {
  const ground = groundOfSet(id)
  if (ground) {
    return { name: ground.name, ...blocksFromPlacements(groundSetBlocks(ground)) }
  }

  const world = await findWorld(supabase, id)
  if (world) return { name: world.name, ...blocksFromWorld(world.document, SET_BLOCK_CAP) }

  const standing = await findStanding(supabase, id)
  if (!standing) return null

  const blocks = await listLoungeBlocks(supabase, standing.tenantId, id)
  return { name: standing.name, ...blocksFromPlacements(blocks) }
}

/**
 * A lounge, a room or an arena, by its world id.
 *
 * The three things `resolveWorld` in the lounge says can be named. Errors read
 * as absent: a signed-out viewer may not select from these tables at all, and
 * what they should get is a scene without its set rather than a failure.
 */
async function findStanding(
  supabase: Client,
  id: string,
): Promise<{ tenantId: string; name: string } | null> {
  const [room, arena, lounge] = await Promise.all([
    supabase.from('rooms_read_model').select('tenant_id, name').eq('room_id', id).maybeSingle(),
    supabase
      .from('battlefields_read_model')
      .select('tenant_id, name')
      .eq('world_id', id)
      .maybeSingle(),
    // The lounge's world id is the space's own.
    supabase.from('tenants_read_model').select('id, name').eq('id', id).maybeSingle(),
  ])

  if (room.data) return { tenantId: room.data.tenant_id, name: room.data.name }
  if (arena.data) return { tenantId: arena.data.tenant_id, name: arena.data.name }
  if (lounge.data) return { tenantId: lounge.data.id, name: `${lounge.data.name} lounge` }
  return null
}
