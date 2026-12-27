import 'server-only'
import { listBattlefields } from '@/domain/battlefields/queries'
import { listRooms } from '@/domain/rooms/queries'
import { groundSets } from '@/domain/scenes/ground-sets'
import type { PickableWorld, WorldShelf } from '@/domain/scenes/pickable-world'
import {
  listPublicWorlds,
  listSpaceWorlds,
  listWorldsById,
  type WorldSummary,
} from '@/domain/worlds/queries'
import type { Client } from '@/es/store'

/**
 * Every world a scene made in this space can stand in.
 *
 * The pickers - the studios' set browser and the places in a show's bible -
 * used to ask for published worlds alone, which is the right corpus for
 * *discovery* and the wrong one for "choose a place": the room everybody is
 * standing in was not on the list, and neither was the living room every space
 * can lay with one click.
 *
 * In the order somebody looks: their own places, then the ready-made ones, then
 * everybody's. A space's own worlds have no uses or views yet, so any ranking
 * that mixed the lists would bury them by construction.
 */
export async function listPickableWorlds(
  supabase: Client,
  tenant: { id: string; name: string },
  /** Ids already chosen somewhere, so what is in use is always on the list. */
  inUse: readonly string[] = [],
): Promise<PickableWorld[]> {
  const [rooms, arenas, built, shared, chosen] = await Promise.all([
    listRooms(supabase, tenant.id),
    listBattlefields(supabase, tenant.id),
    listSpaceWorlds(supabase, tenant.id),
    listPublicWorlds(supabase, { limit: 40 }),
    listWorldsById(supabase, inUse),
  ])

  const places = [
    { id: tenant.id, name: `${tenant.name} lounge` },
    ...rooms
      // A room that is a level has no blocks of its own, and a room with a price
      // on the door is not looked into for free.
      .filter((room) => room.xpRef === null && room.doorPrice === 0)
      .map((room) => ({ id: room.roomId, name: room.name })),
    ...arenas.map((arena) => ({ id: arena.worldId, name: arena.name })),
  ]
  const standing = await builtIn(supabase, tenant.id, places)

  const all: PickableWorld[] = [
    ...standing.map(({ id, name }) => ({
      id,
      name,
      blocks: null,
      poster: null,
      origin: 'space' as const,
      spaceName: tenant.name,
      shelf: 'space' as const,
    })),
    ...built.map((world) => ({ ...pickable(world, 'space'), spaceName: tenant.name })),
    ...groundSets(),
    ...[...chosen, ...shared].map((world) => pickable(world, 'community')),
  ]

  // A space's own published world is on two lists, and a picker that shows it
  // twice looks like the space published it twice. The first one wins.
  const seen = new Set<string>()
  return all.filter((world) => !seen.has(world.id) && seen.add(world.id))
}

/**
 * The places somebody has built anything in.
 *
 * A new space has a lounge and nothing in it, and offering that as a set - first
 * on the list, because it is theirs - is offering an empty stage.
 */
async function builtIn<Place extends { id: string }>(
  supabase: Client,
  tenantId: string,
  places: Place[],
): Promise<Place[]> {
  const built = await Promise.all(
    places.map(async (place) => {
      const { data } = await supabase
        .from('lounge_blocks_read_model')
        .select('x')
        .eq('tenant_id', tenantId)
        .eq('world_id', place.id)
        .limit(1)
      return (data ?? []).length > 0
    }),
  )
  return places.filter((_, index) => built[index])
}

/** The same list for the backoffice, which has no space to have rooms in. */
export async function listPlatformPickableWorlds(supabase: Client): Promise<PickableWorld[]> {
  return [...groundSets(), ...(await findPickableWorlds(supabase, '', 40))]
}

/** Everybody's worlds by name, for a picker whose list ran out. */
export async function findPickableWorlds(
  supabase: Client,
  term: string,
  limit = 24,
): Promise<PickableWorld[]> {
  const found = await listPublicWorlds(supabase, { q: term, limit })
  return found.map((world) => pickable(world, 'community'))
}

function pickable(world: WorldSummary, shelf: WorldShelf): PickableWorld {
  return {
    id: world.id,
    name: world.name,
    blocks: world.blocks,
    poster: world.poster,
    origin: world.origin,
    spaceName: world.spaceName,
    shelf,
  }
}
