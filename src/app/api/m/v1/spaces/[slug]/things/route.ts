import 'server-only'
import { NextResponse } from 'next/server'
import type { BlueprintSummary, ThingSummary, ThingsResponse } from '@kxb/api'
import { readUsernames } from '@/domain/profile/username-queries'
import { thumbnailFor } from '@/domain/thingiverse/models'
import { listBlueprints, listThings } from '@/domain/thingiverse/queries'
import { thingiverseProjection } from '@/domain/thingiverse/projection'
import { runProjection } from '@/es/projection'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'
import { thingiverseOpen } from '@/lib/tenant'

/**
 * The things standing in the lounge, and the shelf they came from - a phone's
 * view of the thingiverse.
 *
 * A snapshot for a list screen and a shelf to summon from, not a way to watch
 * the lounge play: a driven thing's phase, a fight's damage, a craft queue -
 * none of it touches a table the server could answer a phone from. See
 * `packages/api/src/contract/things.ts` for the fuller argument.
 */

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  /**
   * The same question every web reader asks, and now the same function -
   * `thingiverseOpen`, which every surface in `src/app/t/[slug]` and the server
   * action in `src/domain/thingiverse/actions.ts` also go through. It used to
   * be a pair spelled out here, flag and `xo` tier, and the tier half is gone;
   * the helper carries the argument.
   *
   * A 404, which is the one refusal a phone gets for anything it cannot have.
   */
  if (!thingiverseOpen(door.context)) {
    return apiError('notFound', 404, 'No such space.')
  }

  const { supabase, tenant, user } = door.context

  // The same line every web reader runs first - a read model is only as fresh
  // as the last fold.
  await runProjection(supabase, thingiverseProjection, tenant.id)

  const [things, blueprints] = await Promise.all([
    // The lounge's worldId IS the tenant id - rooms have their own, and the
    // phone starts with the lounge, the one place every member already shares.
    listThings(supabase, tenant.id, tenant.id, user.id),
    listBlueprints(supabase, tenant.id, user.id),
  ])

  // Names for whoever placed something, resolved in one round trip rather
  // than one per thing - the same batching `listNeighbours` and `listMembers`
  // do. Ids with no row are simply absent from the map, which is what turns
  // into `null` below rather than a guessed name.
  const placedByIds = [
    ...new Set(things.flatMap((thing) => (thing.placedBy ? [thing.placedBy] : []))),
  ]
  const names = await readUsernames(supabase, placedByIds)

  const body: ThingsResponse = {
    things: things.flatMap((thing): ThingSummary[] => {
      // A projection mid-replay: the row points at a blueprint that has not
      // folded yet. Transient, and gone by the next read - skipped rather
      // than drawn with a guessed name.
      if (!thing.blueprint) return []

      const spec = thing.blueprint.spec
      return [
        {
          id: thing.id,
          name: thing.blueprint.name,
          x: thing.x,
          z: thing.z,
          scale: thing.scale,
          placedBy: thing.placedBy ? (names.get(thing.placedBy) ?? null) : null,
          keep: thing.keep,
          drives: !!spec.vehicle,
          fights: !!spec.fight,
          crafts: !!spec.craft,
          usable: !!spec.use,
        },
      ]
    }),
    blueprints: blueprints.map(
      (blueprint): BlueprintSummary => ({
        id: blueprint.id,
        name: blueprint.name,
        tags: [...blueprint.spec.tags],
        visibility: blueprint.visibility,
        mine: blueprint.mine,
        price: blueprint.spec.price ?? null,
        thumb: thumbnailFor(blueprint.spec.model),
        reportable: !blueprint.mine,
      }),
    ),
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}
