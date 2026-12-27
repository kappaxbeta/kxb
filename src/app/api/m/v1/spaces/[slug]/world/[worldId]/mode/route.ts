import { NextResponse } from 'next/server'
import { worldModeSchema } from '@kxb/api'
import { resolveWorld } from '@/domain/lounge/world-access'
import { assertOwned, guardFrom, run } from '@/domain/rooms/open'
import { tenantDecider } from '@/domain/tenants/aggregate'
import { executeCommand } from '@/es/command'
import { ConcurrencyError, DomainError } from '@/es/errors'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * Flipping one world between building and sparring.
 *
 * The switch the web puts in the rail's Room tab, for a phone standing in the
 * world - and the reason it has to exist here is the one the web wrote down
 * when it added `setRoomMode`: a room page that hardcoded creative "left an
 * owner standing in a room with no way out of it". A phone that could walk
 * into a battle-mode room and not leave it would be that bug again, on a
 * device with no second window to fix it from.
 *
 * ---------------------------------------------------------------------------
 * Two streams, one endpoint
 * ---------------------------------------------------------------------------
 * A room's mode is a fact about the room and lives on its own stream; the
 * lounge's is a column on the tenant, because the lounge is not a room in the
 * database. That is exactly why the phone sends a world id and two words and
 * nothing else: which stream the flip lands on is our business, and a client
 * that knew it would be a client holding a belief about our tables.
 *
 * Neither arm is written here. The room arm is the same `guardFrom` +
 * `assertOwned` + `run` triple `setRoomMode` composes, and the lounge arm is
 * `dispatch` from `domain/tenants/actions.ts` with the cookie door taken off -
 * both deciders enforce owner-or-admin themselves and no-op an unchanged mode,
 * which is what makes this route a door rather than a second copy of the rule.
 *
 * No revalidation on either path, and that is carried over rather than
 * forgotten: the person flipping this is standing in a live canvas. On the web
 * the re-render would tear the scene down; here the phone re-reads the world
 * itself and remounts the WebView, which is the same decision made by the side
 * that can see the canvas.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string; worldId: string }> },
) {
  const { slug, worldId } = await params

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }

  const parsed = worldModeSchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'That is not a mode.')

  const door = await requireBearerTenant(request, slug)
  if (!door.ok) return door.response

  const { supabase, tenant, user } = door.context

  const world = await resolveWorld(supabase, tenant.id, worldId)
  if (!world.ok) return apiError('notFound', 404, 'No such world.')

  if (world.kind === 'battlefield') {
    /**
     * A battlefield has no mode to flip - it is a place fights happen, and it
     * is built from its own builder. Said plainly rather than 404'd: the world
     * is one this caller can see, so pretending it is missing would be a
     * different lie from the one the 404 above tells.
     */
    return apiError('blocked', 403, 'A battlefield has no mode.')
  }

  if (world.kind === 'room') {
    const guarded = guardFrom(door.context)
    if (!guarded.ok) return apiError('blocked', 403, guarded.error)

    const owned = await assertOwned(guarded.supabase, guarded.tenantId, world.worldId)
    if (!owned.ok) return apiError('notFound', 404, 'No such world.')

    const result = await run(
      guarded,
      world.worldId,
      { type: 'SetRoomMode', actorId: guarded.userId, mode: parsed.data.mode },
      owned.slug,
      // See the note at the top: the caller is standing in the canvas.
      false,
    )
    if (!result.ok) return apiError('blocked', 403, result.error)

    return new NextResponse(null, { status: 204, headers: { 'cache-control': 'no-store' } })
  }

  /**
   * The lounge, whose mode is a column on the tenant's own stream.
   *
   * The role check is the decider's (`requireRole` in the tenant aggregate),
   * not this route's, and deliberately so: it is the same check the web's
   * action leans on, and a copy here would be a second opinion about who may
   * flip a switch. An unchanged mode is a no-op there too, so pressing the
   * button you are already on writes nothing.
   */
  try {
    await executeCommand({
      supabase,
      decider: tenantDecider,
      tenantId: tenant.id,
      // A tenant's stream id is its tenant id, which is also the lounge's world id.
      streamId: tenant.id,
      command: { type: 'SetLoungeMode', actorId: user.id, mode: parsed.data.mode },
      metadata: { actorId: user.id },
    })
  } catch (error) {
    if (error instanceof DomainError) return apiError('blocked', 403, error.message)
    if (error instanceof ConcurrencyError) {
      return apiError('blocked', 409, 'That changed elsewhere. Try again.')
    }
    throw error
  }

  return new NextResponse(null, { status: 204, headers: { 'cache-control': 'no-store' } })
}
