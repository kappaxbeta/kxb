import { NextResponse } from 'next/server'
import { newSceneRenderSchema, type RenderView, type RendersResponse } from '@kxb/api'
import { isSettled, type RenderJob, renderUrl } from '@/domain/renders/jobs'
import { listTenantRenderJobs } from '@/domain/renders/queries'
import { findScene } from '@/domain/scenes/queries'
import { parseShot } from '@/domain/studio/shot'
import { env } from '@/lib/env'
import type { Json } from '@/lib/supabase/database.types'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * A job as the wire sees it.
 *
 * Not shared with the detail route by import - there is no `_lib` folder
 * under `/api/m`, and inventing one for a caller of two would be the
 * machinery this house style spends its comments arguing against. The detail
 * route keeps its own ten-line copy.
 */
function toRenderView(job: RenderJob): RenderView {
  return {
    id: job.id,
    status: job.status,
    settled: isSettled(job.status),
    attempts: job.attempts,
    width: job.width,
    height: job.height,
    sceneId: job.sceneId,
    error: job.error,
    url: job.storagePath ? renderUrl(env.supabaseUrl(), job.storagePath) : null,
    createdAt: job.createdAt,
    finishedAt: job.finishedAt,
  }
}

/**
 * The renders this space has asked for.
 *
 * Gated on `scenes`, not on `renders`: the `renders` flag gates *accepting*
 * work at the chokepoint in the actions, and reading a queue is not accepting
 * work. A space that can see the studio may watch what it already asked for,
 * even after the tap that requests new ones has been shut off.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const { supabase, tenant, features } = door.context
  if (!features.scenes) return apiError('notFound', 404, 'No such space.')

  const jobs = await listTenantRenderJobs(supabase, tenant.id, { limit: 30 })

  const body: RendersResponse = {
    renders: jobs.map(toRenderView),
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

/**
 * Queue a render of a scene the phone already sees in the studio.
 *
 * Body is parsed before the door, the house pattern in `tasks/route.ts`: a
 * malformed body is a `400` regardless of who sent it, and there is no reason
 * to spend a round trip on `requireBearerTenant` to find that out.
 */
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

  const parsed = newSceneRenderSchema.safeParse(payload)
  if (!parsed.success) {
    return apiError('invalid', 400, parsed.error.issues[0]?.message ?? 'Bad render request.')
  }

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const { supabase, tenant, user, features } = door.context
  if (!features.scenes) return apiError('notFound', 404, 'No such space.')

  /**
   * `renders` gates *accepting* work (see the note on `actorFor` in
   * `src/domain/renders/actions.ts`); the GET above deliberately ignores it
   * because reading a queue is not accepting work, and this POST is exactly
   * where it belongs on the bearer path - a third door into the same table,
   * guarding itself the way each door does.
   */
  if (!features.renders) return apiError('blocked', 403, 'Renders are switched off for this space.')

  const scene = await findScene(supabase, parsed.data.sceneId)
  if (!scene) return apiError('notFound', 404, 'No such scene.')

  // Same scope guard as the scene-detail route: another space's private scene
  // does not exist as far as this space is concerned.
  if (scene.tenantId !== tenant.id && scene.origin !== 'platform') {
    return apiError('notFound', 404, 'No such scene.')
  }

  /**
   * Parsed again on the way in - the same reasoning `requestRender` in
   * `src/domain/renders/actions.ts` writes down: the row can outlive a pack
   * removal, so a document that was valid when it was saved may not be valid
   * by the time it is drawn.
   */
  const shot = parseShot(scene.document)

  const atSeconds = Math.min(Math.max(parsed.data.at ?? 0, 0), shot.duration)

  const { data, error } = await supabase
    .from('render_jobs')
    .insert({
      document: shot as unknown as Json,
      at_seconds: atSeconds,
      width: parsed.data.width ?? shot.width,
      height: parsed.data.height ?? shot.height,
      source: 'phone',
      scene_id: scene.id,
      tenant_id: tenant.id,
      requested_by: user.id,
    })
    .select('id')
    .single()

  if (error) return apiError('invalid', 400, 'Could not register the render.')

  // 202 rather than 201: nothing has been drawn yet, a job has been
  // registered - the same distinction `/api/renders` draws.
  return NextResponse.json({ id: data.id }, { status: 202, headers: { 'cache-control': 'no-store' } })
}
