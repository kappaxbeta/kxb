import { NextResponse } from 'next/server'
import type { Json } from '@/lib/supabase/database.types'
import {
  saveSceneSchema,
  type SaveSceneResponse,
  type SceneDocumentResponse,
} from '@kxb/api'
import { avatarUrl, isSkinLook } from '@/domain/lounge/avatars'
import { modelUrl as blockUrl } from '@/domain/lounge/palette'
import { findScene } from '@/domain/scenes/queries'
import { withBangs } from '@/domain/studio/bang'
import { resolveSet } from '@/domain/scenes/resolve-set'
import { RIGGED_CLIP_SOURCES, RIGGED_CLIPS, RIGGED_SCALE } from '@/domain/studio/rig'
import { drawingOf, modelUrlFor } from '@/domain/thingiverse/models'
import { parseShot } from '@/domain/studio/shot'
import { apiError } from '@/lib/mobile/auth'
import { sceneSummary } from '@/lib/mobile/scene-summary'
import { requireStudioReader, requireStudioWriter } from '@/lib/mobile/studio-door'

/**
 * One scene as a document: the shot itself, out and back.
 *
 * ---------------------------------------------------------------------------
 * Why this is a second route beside `../route.ts`
 * ---------------------------------------------------------------------------
 * The route next door answers the *reader's* question - runtime, cast, and
 * every line anybody says - and it is what a list screen and a table read are
 * built on. This one answers the editor's, and the two are worth separating
 * precisely because the document is expensive: tens of kilobytes of camera
 * keys and tracks, wanted by somebody who has opened one scene and meant to,
 * and by nobody who is scrolling a list.
 *
 * ---------------------------------------------------------------------------
 * The parser is on this side, twice
 * ---------------------------------------------------------------------------
 * `parseShot` runs on the way out and again on the way in, and neither is
 * belt-and-braces.
 *
 * Outbound, because a stored row can outlive the packs it names: a scene saved
 * when `hay_bale` existed is a scene with a dead model id in it the week after
 * that pack is pruned, and the parser drops what it does not recognise. A
 * client handed the raw row would fetch a glTF that is not there and hang on a
 * suspense boundary forever - the failure `src/domain/scenes/queries.ts:36`
 * documents.
 *
 * Inbound, because a phone's edit has to be checked by the same parser a
 * browser's is. What is stored is what the parser returned, never the bytes
 * that arrived - the same discipline `measure()` in `src/domain/scenes/actions.ts`
 * keeps, and the reason a client may be as wrong as it likes without being able
 * to write a scene that will not open.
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

  // The same scope guard the sibling route keeps: row level security may admit
  // another space's public scene, and this space's studio still has no claim on
  // a stranger's work. A platform scene is the exception - those are kxb's, and
  // shown everywhere on purpose.
  if (scene.tenantId !== tenant.id && scene.origin !== 'platform') {
    return apiError('notFound', 404, 'No such scene.')
  }

  /**
   * The files this scene names, resolved here.
   *
   * Only what it actually references: a scene with two props and a floor of
   * grass makes three entries, not a catalogue. The ground's own top block is
   * added by hand because it is named in `ground.top` rather than in `blocks` -
   * the one model a scene can use without ever listing it.
   */
  const models: Record<string, string> = {}
  const drawings: Record<string, { scale: number; lift: number }> = {}
  const place = (model: string) => {
    if (model in models) return
    // The web's own choice, made in `<Block>`: a catalogue model has its own
    // file, size and lift; anything else is a palette block.
    const drawing = drawingOf(model)
    if (drawing) {
      models[model] = modelUrlFor(model)
      drawings[model] = drawing
    } else {
      models[model] = blockUrl(model)
    }
  }
  // What a prop turns into when it goes off, as props the phone already draws.
  const blocks = withBangs(scene.document.blocks)
  for (const block of blocks) place(block.model)
  if (scene.document.ground) place(scene.document.ground.top)
  // The ground's sides. Named by the page rather than the document, so it is
  // sent whenever there is a ground to stand it under.
  if (scene.document.ground) place('dirt')

  /**
   * Bodies: an animal is one file with its own clips; a skin is a pack model
   * that borrows the shared rig's clips and is drawn smaller - `RiggedPeep` in
   * the web stage, said here as data.
   */
  const bodies: Record<string, string> = {}
  const rigs: Record<string, { scale: number; clips: Record<string, string> }> = {}
  for (const actor of scene.document.cast) {
    if (actor.avatar in bodies) continue
    if (isSkinLook(actor.avatar)) {
      bodies[actor.avatar] = `/xp/packs/${actor.avatar}.glb`
      rigs[actor.avatar] = { scale: RIGGED_SCALE, clips: { ...RIGGED_CLIPS } }
    } else {
      bodies[actor.avatar] = avatarUrl(actor.avatar)
    }
  }

  /**
   * The world the scene stands in, resolved through the caller's own client -
   * so a private world is as invisible here as on the web, and the scene
   * simply stands in nothing. Its blocks are palette blocks (`toBlocks`).
   */
  let set: SceneDocumentResponse['set'] = null
  if (scene.document.set) {
    const imported = await resolveSet(supabase, scene.document.set.worldId)
    if (imported) {
      // Moved here, so the phone draws a list and need not know why.
      const [dx, dy, dz] = scene.document.set.from ?? [0, 0, 0]
      for (const block of imported.blocks) place(block.model)
      set = {
        name: imported.name,
        blocks: imported.blocks.map((block) => ({
          model: block.model,
          x: block.x - dx,
          top: block.top - dy,
          z: block.z - dz,
          rotation: block.rotation,
        })),
      }
    }
  }

  const body: SceneDocumentResponse = {
    scene: sceneSummary(scene),
    document: { ...scene.document, blocks },
    models,
    bodies,
    // A skin carries no clips of its own; the rig's are what make it move.
    clipFiles: Object.keys(rigs).length > 0 ? [...RIGGED_CLIP_SOURCES] : [],
    drawings,
    rigs,
    set,
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

export async function POST(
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

  const parsed = saveSceneSchema.safeParse(payload)
  if (!parsed.success) {
    return apiError('invalid', 400, parsed.error.issues[0]?.message ?? 'Bad save.')
  }

  const door = await requireStudioWriter(request, slug)
  if (!door.ok) return door.response

  const { supabase, tenant } = door.context

  const scene = await findScene(supabase, id)
  if (!scene) return apiError('notFound', 404, 'No such scene.')

  /**
   * A platform scene is readable here and not writable.
   *
   * The read above deliberately admits kxb's own scenes so a space can open one
   * and learn from it. Saving over one from a phone is a different act, and the
   * answer is the same 404 rather than a 403: a refusal that names what it is
   * protecting is an advertisement for it.
   */
  if (scene.tenantId !== tenant.id) return apiError('notFound', 404, 'No such scene.')

  /**
   * Somebody else saved while this phone had the scene open.
   *
   * `updatedAt` is the stamp the client was handed, compared as a string
   * because that is what it is on both sides - no clock arithmetic, no
   * timezone, and no chance of two saves a millisecond apart comparing equal
   * after a round trip through a float.
   */
  if (scene.updatedAt !== parsed.data.baseVersion) {
    return apiError(
      'blocked',
      409,
      'Somebody saved this scene while you had it open. Open it again to keep their work.',
    )
  }

  const shot = parseShot(parsed.data.document)
  const stamp = new Date().toISOString()

  const { data: written, error } = await supabase
    .from('published_scenes')
    .update({
      // From the parsed shot rather than from what arrived, so the row holds
      // exactly what the parser admitted. `measure()` in the web's own action
      // says the same thing in the same words.
      document: JSON.parse(JSON.stringify(shot)) as Json,
      seconds: Math.round(shot.duration * 100) / 100,
      cast_size: shot.cast.length,
      ...(parsed.data.name === undefined ? {} : { name: parsed.data.name }),
      updated_at: stamp,
    })
    .eq('id', scene.id)
    .select('updated_at')
    .maybeSingle()

  // Row level security decides who may write here, so a refusal arrives as an
  // error rather than as a row count - and its message is the database's, which
  // is not a sentence for a person.
  if (error) return apiError('invalid', 400, 'Could not save that scene.')

  if (!written) return apiError('blocked', 403, 'This scene is not yours to change.')

  /**
   * The stamp as the database spells it, not as it was sent.
   *
   * `toISOString()` writes `...42.583Z`; a `timestamptz` reads back as
   * `...42.583+00:00`, and drops trailing zeros from the fraction besides. The
   * guard above compares strings, so handing back the one this route made
   * meant every second save in a row was refused as somebody else's - the
   * phone's editor could save exactly once per visit.
   */
  const body: SaveSceneResponse = { version: written.updated_at }
  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}
