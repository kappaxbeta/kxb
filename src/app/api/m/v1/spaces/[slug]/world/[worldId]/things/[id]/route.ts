import { NextResponse } from 'next/server'
import { placeThingSchema, type PlaceThingResponse } from '@kxb/api'
import { buildMode, resolveWorld } from '@/domain/lounge/world-access'
import { dismissThingFor, placeThingFor } from '@/domain/thingiverse/dispatch'
import { listThings } from '@/domain/thingiverse/queries'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * Take a thing away again: the app's "take it back" just after a summon, and
 * its loans on the way out of a world.
 *
 * Your own go in any mode, because a loan is taken back on leaving and the
 * room may have flipped to battle since. Anybody else's is building, and is
 * refused where building is.
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ slug: string; worldId: string; id: string }> },
) {
  const { slug, worldId, id } = await params

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const { supabase, tenant, user } = door.context
  const world = await resolveWorld(supabase, tenant.id, worldId)
  if (!world.ok) return apiError('notFound', 404, 'No such world.')

  const thing = (await listThings(supabase, tenant.id, world.worldId, user.id)).find(
    (one) => one.id === id,
  )
  if (!thing) return apiError('notFound', 404, 'That is not standing here.')

  const locked = thing.placedBy === user.id ? null : buildMode(world, tenant.loungeMode)
  if (locked) return apiError('blocked', 403, locked)

  const result = await dismissThingFor(door.context, id)
  if (!result.ok) return apiError('blocked', 403, result.error)

  return new NextResponse(null, { status: 204 })
}

/**
 * Move, turn or resize a thing: the web's E, for a phone. Building, so it is
 * refused where building is - anybody who may build may move anybody's, as on
 * the web.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ slug: string; worldId: string; id: string }> },
) {
  const { slug, worldId, id } = await params

  const parsed = placeThingSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return apiError('invalid', 400, 'Say where it goes.')

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const { supabase, tenant, user } = door.context
  const world = await resolveWorld(supabase, tenant.id, worldId)
  if (!world.ok) return apiError('notFound', 404, 'No such world.')

  const locked = buildMode(world, tenant.loungeMode)
  if (locked) return apiError('blocked', 403, locked)

  const standing = () =>
    listThings(supabase, tenant.id, world.worldId, user.id).then((things) =>
      things.find((one) => one.id === id),
    )
  const thing = await standing()
  if (!thing) return apiError('notFound', 404, 'That is not standing here.')

  const result = await placeThingFor(door.context, thing, parsed.data)
  if (!result.ok) return apiError('blocked', 403, result.error)

  const now = (await standing()) ?? thing
  const body: PlaceThingResponse = {
    // Read by everybody else in the room, whose it is not.
    row: { ...now, blueprint: now.blueprint && { ...now.blueprint, mine: false } },
  }
  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}
