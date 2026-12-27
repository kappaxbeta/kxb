import { NextResponse } from 'next/server'
import type { PreviewPlayback, ScenePlaybackResponse } from '@kxb/api'
import { findScene } from '@/domain/scenes/queries'
import { parseShot } from '@/domain/studio/shot'
import { apiError } from '@/lib/mobile/auth'
import { playbackFrames } from '@/lib/mobile/playback-frames'
import { requireStudioReader, requireStudioWriter } from '@/lib/mobile/studio-door'

/**
 * One scene's timeline, as frames - `sceneAt` run here so the phone never holds
 * a copy of the motion rules. See `packages/api/src/contract/playback.ts`.
 *
 * The same scope the scene's other reads keep: this space's own scenes, and
 * kxb's, which every studio is shown to learn from.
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
  if (!scene || (scene.tenantId !== tenant.id && scene.origin !== 'platform')) {
    return apiError('notFound', 404, 'No such scene.')
  }

  const asked = Number(new URL(request.url).searchParams.get('fps'))
  const { fps, frames } = playbackFrames(scene.document, asked)

  const body: ScenePlaybackResponse = {
    duration: scene.document.duration,
    fps,
    frames,
    version: scene.updatedAt,
  }

  // Every answer here is one person's standing in one space, so nothing
  // between the server and the phone may keep a copy.
  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

/**
 * The editor's preview: the working copy, sampled, and nothing stored.
 *
 * Behind the writer's door rather than the reader's, because the only person
 * with a working copy of this scene is somebody who may save it - and a route
 * that ran the sampler over any document anybody posted would be a free
 * renderer's worth of CPU for whoever found it. The scene must be this space's
 * own for the same reason a save must.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  const { slug, id } = await params

  let payload: PreviewPlayback
  try {
    payload = (await request.json()) as PreviewPlayback
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }
  if (!payload || typeof payload !== 'object' || !('document' in payload)) {
    return apiError('invalid', 400, 'Send the document to preview.')
  }

  const door = await requireStudioWriter(request, slug)
  if (!door.ok) return door.response

  const { supabase, tenant } = door.context

  const scene = await findScene(supabase, id)
  if (!scene || scene.tenantId !== tenant.id) return apiError('notFound', 404, 'No such scene.')

  // Parsed exactly as a save would parse it, so the preview is what saving
  // would keep - a beat the parser drops is a beat that does not play.
  const shot = parseShot(payload.document)
  const { fps, frames } = playbackFrames(shot, payload.fps)

  const body: ScenePlaybackResponse = {
    duration: shot.duration,
    fps,
    frames,
    version: scene.updatedAt,
  }
  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}
