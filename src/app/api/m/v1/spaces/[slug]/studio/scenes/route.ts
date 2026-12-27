import { NextResponse } from 'next/server'
import { newSceneSchema, type NewSceneResponse, type StudioScenesResponse } from '@kxb/api'
import { findScene, listScenes } from '@/domain/scenes/queries'
import { DEFAULT_SHOT, parseShot, type ShotSpec } from '@/domain/studio/shot'
import { findTemplate } from '@/domain/studio/templates'
import type { Json } from '@/lib/supabase/database.types'
import { apiError } from '@/lib/mobile/auth'
import { sceneSummary } from '@/lib/mobile/scene-summary'
import { requireStudioReader, requireStudioWriter } from '@/lib/mobile/studio-door'

/**
 * This space's studio, as a grid of cards.
 *
 * Members only, and only where the `scenes` flag is on - see
 * `@/lib/mobile/studio-door`. A space with the flag off is a space whose studio
 * does not exist, not one that explains itself.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const door = await requireStudioReader(request, slug)
  if (!door.ok) return door.response

  const { supabase, tenant } = door.context
  const scenes = await listScenes(supabase, { tenantId: tenant.id, limit: 30 })

  const body: StudioScenesResponse = { scenes: scenes.map(sceneSummary) }
  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

/**
 * A new scene: empty, from a worked example, or as a copy of a saved one.
 *
 * The web does each of these as a link that opens the editor with a document in
 * it, and the row is only made at the first save. A phone has no address bar to
 * carry an unsaved document in, so here the row is made at once and opened like
 * any other - which is also the only way the phone's editor, which saves *over*
 * a row, has anything to save over.
 *
 * Whichever source, the document goes through `parseShot` before it is stored,
 * exactly as `publishScene` in `src/domain/scenes/actions.ts` does: a template
 * that named an avatar since retired is repaired here, not saved broken.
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

  const parsed = newSceneSchema.safeParse(payload)
  if (!parsed.success) {
    return apiError('invalid', 400, parsed.error.issues[0]?.message ?? 'Check the details.')
  }

  const door = await requireStudioWriter(request, slug)
  if (!door.ok) return door.response

  const { supabase, tenant, user } = door.context
  const { from } = parsed.data

  let source: ShotSpec
  let forkedFrom: string | null = null

  if (from.kind === 'blank') {
    // What the web's video editor opens with when it is given nothing.
    source = DEFAULT_SHOT
  } else if (from.kind === 'template') {
    const template = findTemplate(from.id)
    if (!template) return apiError('notFound', 404, 'No such example.')
    source = template.shot
  } else {
    const parent = await findScene(supabase, from.sceneId)
    // The same scope the read routes keep: this space's own, or kxb's. A
    // stranger's public scene is readable by row level security, and still not
    // something this studio was shown to copy.
    if (!parent || (parent.tenantId !== tenant.id && parent.origin !== 'platform')) {
      return apiError('notFound', 404, 'No such scene.')
    }
    source = parent.document
    forkedFrom = parent.id
  }

  const shot = parseShot(JSON.parse(JSON.stringify(source)))

  const { data, error } = await supabase
    .from('published_scenes')
    .insert({
      name: parsed.data.name,
      blurb: parsed.data.blurb || null,
      visibility: parsed.data.visibility ?? 'private',
      origin: 'space',
      tenant_id: tenant.id,
      author_id: user.id,
      forked_from: forkedFrom,
      document: JSON.parse(JSON.stringify(shot)) as Json,
      seconds: Math.round(shot.duration * 100) / 100,
      cast_size: shot.cast.length,
    })
    .select('id')
    .single()

  // The database's message is not a sentence for a person.
  if (error || !data) return apiError('invalid', 400, 'Could not make that scene.')

  const made = await findScene(supabase, data.id)
  if (!made) return apiError('invalid', 400, 'Could not make that scene.')

  const body: NewSceneResponse = { scene: sceneSummary(made) }
  return NextResponse.json(body, { status: 201, headers: { 'cache-control': 'no-store' } })
}
