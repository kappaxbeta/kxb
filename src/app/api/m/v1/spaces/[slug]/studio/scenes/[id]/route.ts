import { NextResponse } from 'next/server'
import {
  sceneDetailsSchema,
  type SceneDetailsResponse,
  type SceneLine,
  type StudioSceneResponse,
} from '@kxb/api'
import { findScene } from '@/domain/scenes/queries'
import { apiError } from '@/lib/mobile/auth'
import { sceneSummary } from '@/lib/mobile/scene-summary'
import { requireStudioReader, requireStudioWriter } from '@/lib/mobile/studio-door'

/**
 * One scene, read rather than played.
 *
 * A `ShotSpec` is tens of kilobytes of camera keys, light rigs and material
 * overrides - built for a Chromium worker to render, not for a phone to hold
 * in memory or draw. So the document itself never crosses this wire. What
 * does is the two things a video document contains that survive the trip to
 * a screen with no renderer: its *facts* - runtime, cast, dimensions - and
 * its *script* - every line anybody says, in order. A phone cannot play a
 * shot, but it can read one.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  const { slug, id } = await params

  const door = await requireStudioReader(request, slug)
  if (!door.ok) return door.response

  const { supabase, tenant } = door.context

  const scene = await findScene(supabase, id)
  if (!scene) return apiError('notFound', 404, 'No such scene.')

  /**
   * RLS may admit another space's *public* scene - that is what lets the
   * platform catalogue fork into anybody's studio - but this space's studio
   * still should not list strangers' work as if it were its own. A scene that
   * belongs to nobody at all (`origin: 'platform'`) is the exception: those
   * are kxb's, shown everywhere on purpose.
   */
  if (scene.tenantId !== tenant.id && scene.origin !== 'platform') {
    return apiError('notFound', 404, 'No such scene.')
  }

  const lines: SceneLine[] = scene.document.cast
    .flatMap((actor) =>
      actor.actions
        .filter((action) => action.kind === 'talk')
        .map((action) => ({ at: action.t, speaker: actor.name, text: action.text })),
    )
    .sort((a, b) => a.at - b.at)

  const body: StudioSceneResponse = {
    scene: {
      ...sceneSummary(scene),
      width: scene.document.width,
      height: scene.document.height,
      fps: scene.document.fps,
      cast: scene.document.cast.map((actor) => actor.name),
      lines,
    },
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

/**
 * Renaming, describing, sharing - the web's save panel, without the document.
 *
 * Only this space's own scenes: a platform scene is readable here and not
 * writable, and the answer is the same 404 the document save gives. The stamp
 * check is that route's too, and for the same reason - a rename from a phone
 * must not quietly undo one made in a browser a minute earlier.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  const { slug, id } = await params

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }

  const parsed = sceneDetailsSchema.safeParse(payload)
  if (!parsed.success) {
    return apiError('invalid', 400, parsed.error.issues[0]?.message ?? 'Check the details.')
  }

  const door = await requireStudioWriter(request, slug)
  if (!door.ok) return door.response

  const { supabase, tenant } = door.context

  const scene = await findScene(supabase, id)
  if (!scene || scene.tenantId !== tenant.id) return apiError('notFound', 404, 'No such scene.')

  if (scene.updatedAt !== parsed.data.baseVersion) {
    return apiError(
      'blocked',
      409,
      'Somebody saved this scene while you had it open. Open it again to keep their work.',
    )
  }

  const { name, blurb, visibility } = parsed.data
  const { data, error } = await supabase
    .from('published_scenes')
    .update({
      ...(name === undefined ? {} : { name }),
      // An empty description is no description, as on the web.
      ...(blurb === undefined ? {} : { blurb: blurb || null }),
      ...(visibility === undefined ? {} : { visibility }),
      updated_at: new Date().toISOString(),
    })
    .eq('id', scene.id)
    .select('id')
    .maybeSingle()

  // No row back is the update policy saying no - the author, or the space's
  // leadership, may change a scene; another member may not. Said the way the
  // web's `updateScene` says it.
  if (error) return apiError('invalid', 400, 'Could not save that scene.')
  if (!data) return apiError('blocked', 403, 'This scene is not yours to change.')

  const fresh = await findScene(supabase, scene.id)
  if (!fresh) return apiError('notFound', 404, 'No such scene.')

  const body: SceneDetailsResponse = { scene: sceneSummary(fresh) }
  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

/**
 * Throwing a scene away. A real delete, as on the web - a scene is a document,
 * not a history, and nothing else holds a key to it: a pinwall post that named
 * it keeps its card and loses the player, by design (see the board's read
 * model, which deliberately has no foreign key here).
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  const { slug, id } = await params

  const door = await requireStudioWriter(request, slug)
  if (!door.ok) return door.response

  const { supabase, tenant } = door.context

  const scene = await findScene(supabase, id)
  if (!scene || scene.tenantId !== tenant.id) return apiError('notFound', 404, 'No such scene.')

  const { data, error } = await supabase
    .from('published_scenes')
    .delete()
    .eq('id', scene.id)
    .select('id')

  if (error) return apiError('invalid', 400, 'Could not delete that scene.')
  if (!data || data.length === 0) {
    return apiError('blocked', 403, 'This scene is not yours to delete.')
  }

  return NextResponse.json({ ok: true }, { headers: { 'cache-control': 'no-store' } })
}
