import { NextResponse } from 'next/server'
import { summonSchema, type SummonResponse } from '@kxb/api'
import { WORLD_EN } from '@/app/i18n/world'
import { listLoungeBlocks } from '@/domain/lounge/queries'
import { buildMode, resolveWorld } from '@/domain/lounge/world-access'
import { summonThingFor } from '@/domain/thingiverse/dispatch'
import { thingiverseProjection } from '@/domain/thingiverse/projection'
import { findBlueprint, listThings, type ThingView } from '@/domain/thingiverse/queries'
import { runProjection } from '@/es/projection'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'
import { summonSpot } from '@/lib/mobile/summon-spot'
import { thingiverseOpen } from '@/lib/tenant'

/**
 * Summon one off the shelf, in front of whoever asked - the rail's Summon
 * button, for a phone.
 *
 * The rules are `summonThingFor`'s, the same the web's action runs: write
 * access, the feature, the room's cap, the price. Two more are asked here
 * because the web asks them in its scene and a phone has none: that the world
 * is this space's, and that it is in creative mode.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string; worldId: string }> },
) {
  const { slug, worldId } = await params

  const parsed = summonSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return apiError('invalid', 400, 'Say what to summon, and where you stand.')

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response
  if (!thingiverseOpen(door.context)) return apiError('notFound', 404, 'No such space.')

  const { supabase, tenant, user } = door.context
  const { blueprintId, from, yaw, keep } = parsed.data

  const world = await resolveWorld(supabase, tenant.id, worldId)
  if (!world.ok) return apiError('notFound', 404, 'No such world.')

  const locked = buildMode(world, tenant.loungeMode)
  if (locked) return apiError('blocked', 403, locked)

  await runProjection(supabase, thingiverseProjection, tenant.id)
  const [blueprint, blocks, standing] = await Promise.all([
    findBlueprint(supabase, tenant.id, user.id, blueprintId),
    listLoungeBlocks(supabase, tenant.id, world.worldId),
    listThings(supabase, tenant.id, world.worldId, user.id),
  ])
  if (!blueprint) return apiError('notFound', 404, 'That is not on the shelf')

  const at = summonSpot(from, yaw, blocks, standing)
  if (!at) return apiError('blocked', 403, WORLD_EN.things.noRoom)

  const placed = { ...at, facing: 0, scale: 1, keep }
  const result = await summonThingFor(door.context, {
    blueprintId,
    worldId: world.worldId,
    ...placed,
  })
  if (!result.ok) return apiError('blocked', 403, result.error)

  const row: ThingView = {
    id: result.id,
    blueprintId,
    ...placed,
    tuning: {},
    placedBy: user.id,
    // Read by everybody else in the room, whose it is not.
    blueprint: { ...blueprint, mine: false },
  }
  const body: SummonResponse = { id: result.id, row }
  return NextResponse.json(body, { status: 201, headers: { 'cache-control': 'no-store' } })
}
