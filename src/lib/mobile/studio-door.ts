import { apiError, requireBearerTenant, type BearerTenant } from '@/lib/mobile/auth'
import { hasRole, writeBlockedReason } from '@/lib/tenant'

/**
 * The two doors into a space's studio from the phone: one to look, one to
 * change something.
 *
 * ---------------------------------------------------------------------------
 * Why the writer's door is its own function
 * ---------------------------------------------------------------------------
 * The web's studio asks three things before any write, in `actorFor` in
 * `src/domain/scenes/actions.ts`: is the space's `scenes` flag on, may this
 * account write here at all right now (`writeBlockedReason` - a lapsed plan, an
 * event that has closed), and is it a member rather than a visitor. The phone
 * started with one write route and asked only the first, leaning on row level
 * security for the rest - which holds the row, but answers a lapsed plan with
 * "could not save" instead of the sentence the web shows. With four write
 * routes, the questions live here once so no route can ask fewer of them.
 *
 * Row level security is still the last word on *which* rows; this decides
 * whether the caller is in a position to write any.
 */

/** Members only, flag on. For every studio read. */
export async function requireStudioReader(request: Request, slug: string): Promise<BearerTenant> {
  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door

  // A space with the flag off has no studio, rather than one that explains
  // itself - the same 404 the read routes have always given.
  if (!door.context.features.scenes) {
    return { ok: false, response: apiError('notFound', 404, 'No such space.') }
  }
  return door
}

/** The reader's door, plus the web's two write questions. */
export async function requireStudioWriter(request: Request, slug: string): Promise<BearerTenant> {
  const door = await requireStudioReader(request, slug)
  if (!door.ok) return door

  const blocked = writeBlockedReason(door.context)
  if (blocked) return { ok: false, response: apiError('blocked', 403, blocked) }

  if (!hasRole(door.context, ['owner', 'admin', 'member'])) {
    return {
      ok: false,
      response: apiError('blocked', 403, 'You cannot save scenes in this space.'),
    }
  }
  return door
}
