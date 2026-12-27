import { NextResponse } from 'next/server'
import { arcadeMoveSchema, type ArcadeResponse } from '@kxb/api'
import { putBackXpFor, takeInXpFor } from '@/domain/magazine/dispatch'
import { magazineProjection } from '@/domain/magazine/projection'
import { readShelf } from '@/domain/magazine/shelf'
import { listRooms } from '@/domain/rooms/queries'
import { PICKER_LIMIT, PLAYABLE_MAX } from '@/domain/xps/playable'
import { xpsProjection } from '@/domain/xps/projection'
import { runProjection } from '@/es/projection'
import { toArcadeLevel } from '@/lib/mobile/arcade-level'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'
import { battleOpen, hasRole, writeBlockedReason, xpOpen } from '@/lib/tenant'

/**
 * The arcade, for the app: the magazine, the store, and moving a level between
 * them. See `packages/api/src/contract/arcade.ts`.
 *
 * `readShelf` is the web's own join - Browse and the battle wizard draw the
 * same two halves - so a level the app offers is one the web offers too.
 *
 * Guests may read it, because a guest may summon a match and this is the list
 * the wizard picks from. Moving a level is a member's, which `takeInXpFor` and
 * `putBackXpFor` decide and this only passes on.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const door = await requireBearerTenant(request, slug, { guests: true })
  if (!door.ok) return door.response

  const context = door.context
  if (!xpOpen(context)) return apiError('notFound', 404, 'This space has no arcade.')

  const { supabase, tenant } = context

  // Pages past the first, as a whole number; anything else is the first. The
  // ceiling is the web's - see `PLAYABLE_MAX`.
  const asked = Number(new URL(request.url).searchParams.get('page'))
  const page = Number.isFinite(asked) ? Math.max(0, Math.floor(asked)) : 0
  const limit = Math.min(PLAYABLE_MAX, PICKER_LIMIT * (page + 1))

  // A level saved, or taken in, on the web a moment ago.
  await Promise.all([
    runProjection(supabase, xpsProjection, tenant.id),
    runProjection(supabase, magazineProjection, tenant.id),
  ])

  // Unlisted rooms only for members, as everywhere a guest reads the list.
  const [shelf, rooms] = await Promise.all([
    readShelf(supabase, tenant.id, true, limit),
    listRooms(supabase, tenant.id, { includePrivate: hasRole(context, ['owner', 'admin', 'member']) }),
  ])

  const body: ArcadeResponse = {
    magazine: shelf.inMagazine.map((row) => toArcadeLevel(row, rooms)),
    store: shelf.catalogue.map((row) => toArcadeLevel(row, rooms)),
    more: shelf.hidden > 0 && limit < PLAYABLE_MAX,
    cannotMove: writeBlockedReason(context),
    battles: battleOpen(context),
    mayOpenRooms:
      context.features.lounge &&
      writeBlockedReason(context) === null &&
      hasRole(context, ['owner', 'admin']),
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

/** Take a level into the magazine, or put it back. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }

  const parsed = arcadeMoveSchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'That is not a level to move.')

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response
  if (!xpOpen(door.context)) return apiError('notFound', 404, 'This space has no arcade.')

  const { move, ref } = parsed.data
  const result =
    move === 'take' ? await takeInXpFor(door.context, ref) : await putBackXpFor(door.context, ref)
  if (!result.ok) return apiError('blocked', 403, result.error)

  return NextResponse.json({ ok: true })
}
