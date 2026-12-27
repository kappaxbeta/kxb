'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import {
  type BoardCommand,
  editPostSchema,
  pinPostSchema,
  postIdSchema,
  publishPostSchema,
  reactSchema,
} from '@/domain/board/commands'
import { type BoardGuard, dispatchBoard } from '@/domain/board/dispatch'
import { findScene } from '@/domain/scenes/queries'
import { encodeShot } from '@/domain/studio/shot'
import { requireTenant } from '@/lib/tenant'

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string }

async function dispatch(
  slug: string,
  streamId: string,
  build: (actorId: string, admin: boolean) => BoardCommand,
  { guard }: { guard: BoardGuard },
): Promise<ActionResult<void>> {
  // The rules live in `dispatchBoard`, which the phone's routes call with a
  // bearer-authenticated context; this is the cookie door to the same thing.
  const result = await dispatchBoard(await requireTenant(slug), streamId, build, { guard })
  if (!result.ok) return result
  // The board moved to the workspace root; /dashboard is only a redirect now,
  // so revalidating it would refresh nothing anyone is looking at.
  revalidatePath(`/t/${slug}`)
  return { ok: true, data: undefined }
}

export async function publishPost(
  slug: string,
  body: string,
  pinned = false,
  sceneId: string | null = null,
  imageSlug: string | null = null,
  ink: string | null = null,
): Promise<ActionResult<{ id: string }>> {
  const parsed = publishPostSchema.safeParse({ body, pinned, sceneId, imageSlug, ink })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid notice' }
  }

  /**
   * The scene is checked before the event, not after.
   *
   * An id that survives the schema is only well-formed; it is not necessarily a
   * scene, and it is certainly not necessarily one this poster may see. The
   * check is a plain read, which the row-level policy answers - if it comes
   * back empty the id is dropped and the notice goes up as words, because the
   * alternatives are both worse: refusing loses what somebody wrote, and
   * writing the id anyway puts an unreadable reference into an immutable log.
   *
   * Dropped rather than refused is also the honest reading of what happened.
   * The only ways to get here with an unreadable id are a scene deleted between
   * picking it and pressing post, and a hand-made request - and the second one
   * has no business getting a better error than the first.
   */
  let attached: string | null = null
  let picture: string | null = null
  if (parsed.data.sceneId || parsed.data.imageSlug) {
    const { supabase, tenant } = await requireTenant(slug)

    if (parsed.data.sceneId) {
      const scene = await findScene(supabase, parsed.data.sceneId)
      attached = scene ? scene.id : null
    }

    /**
     * The same check for the picture, one table over.
     *
     * Tenant-scoped as well as policy-checked, which the scene lookup is not
     * and does not need to be: a scene may be another space's public one, and
     * pinning somebody else's shared work is the feature. A picture is a file
     * this space uploaded, so a slug from elsewhere is not a thing to show -
     * the policy would already refuse it, and the `eq` says so out loud.
     */
    if (parsed.data.imageSlug) {
      const { data } = await supabase
        .from('uploads')
        .select('slug')
        .eq('slug', parsed.data.imageSlug)
        .eq('tenant_id', tenant.id)
        .maybeSingle()
      picture = data?.slug ?? null
    }
  }

  // Dropping what was attached is only survivable when there is a notice left.
  // A captionless post from a studio whose scene or picture has gone is a blank
  // card, so that one is refused rather than published empty.
  if (!attached && !picture && parsed.data.body.length === 0) {
    return { ok: false, error: 'That is no longer here' }
  }

  /**
   * Something made in a studio opens the board to everybody who may write in
   * the space.
   *
   * The admin-only rule was about announcements - one voice writes, the room
   * answers - and a scene or a picture somebody made in a studio is not an
   * announcement. It is the room answering, with a thing they made. Words on
   * their own are still admin work, which is why the guard is decided by what
   * is attached rather than by which surface the call came from: a surface is a
   * claim the client makes, and an attachment is a fact this action has
   * checked.
   *
   * Pinning to the top stays admin work whoever posts, because it is a claim on
   * everyone else's attention rather than a post. A member asking for it is
   * quietly given an unpinned notice rather than a refusal - the studio does
   * not offer them the checkbox, so the only way here is a hand-made request.
   */
  const id = randomUUID()
  const result = await dispatch(
    slug,
    id,
    (actorId, admin) => ({
      type: 'PublishPost',
      actorId,
      body: parsed.data.body,
      pinned: admin ? (parsed.data.pinned ?? false) : false,
      sceneId: attached,
      imageSlug: picture,
      /*
        Straight through, unlike the two above it. There is nothing to look up:
        a note is not a reference to a row somebody might not be allowed to
        read, it is the drawing, and the schema has already said it is short
        enough to keep.
      */
      ink: parsed.data.ink ?? null,
    }),
    { guard: attached || picture ? 'member' : 'admin' },
  )

  if (!result.ok) return result
  return { ok: true, data: { id } }
}

/**
 * One pinned scene's document, fetched when somebody presses play.
 *
 * The whole reason the board is cheap to open. A card shows the poster that
 * came down with the row; the shot itself - a few kilobytes of JSON, and then a
 * WebGL canvas and every glTF in it - arrives only for the scene somebody
 * actually chose to watch. Ten scenes on a board is ten pictures, not ten
 * renderers.
 *
 * Returns the studio's own encoding rather than the parsed object, so the
 * player decodes it with exactly the parser the studio writes with and there is
 * no second shape in between.
 */
export async function loadPinnedScene(
  slug: string,
  sceneId: string,
): Promise<ActionResult<{ document: string }>> {
  const { supabase } = await requireTenant(slug)
  const scene = await findScene(supabase, sceneId)
  if (!scene) return { ok: false, error: 'That scene is no longer here' }
  return { ok: true, data: { document: encodeShot(scene.document) } }
}

export async function editPost(
  slug: string,
  id: string,
  body: string,
): Promise<ActionResult<void>> {
  const parsed = editPostSchema.safeParse({ id, body })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid notice' }
  }

  return dispatch(
    slug,
    parsed.data.id,
    (actorId) => ({ type: 'EditPost', actorId, body: parsed.data.body }),
    // Your own words, or an admin's hand on anybody's.
    { guard: 'authorOrAdmin' },
  )
}

export async function pinPost(
  slug: string,
  id: string,
  pinned: boolean,
): Promise<ActionResult<void>> {
  const parsed = pinPostSchema.safeParse({ id, pinned })
  if (!parsed.success) {
    return { ok: false, error: 'Invalid notice' }
  }

  return dispatch(
    slug,
    parsed.data.id,
    (actorId) => ({ type: 'PinPost', actorId, pinned: parsed.data.pinned }),
    // What sits at the top of the board is a claim on everyone's attention, so
    // it stays with the people who answer for the space - including on a
    // notice they did not write.
    { guard: 'admin' },
  )
}

export async function deletePost(slug: string, id: string): Promise<ActionResult<void>> {
  const parsed = postIdSchema.safeParse({ id })
  if (!parsed.success) return { ok: false, error: 'Invalid notice' }

  return dispatch(
    slug,
    parsed.data.id,
    (actorId) => ({ type: 'DeletePost', actorId }),
    // Taking your own scene back down needs no admin; an admin can still take
    // down anybody's.
    { guard: 'authorOrAdmin' },
  )
}

/**
 * Put a face on a notice, or take it back off.
 *
 * Open to every member, including the one who cannot post. The toggle is
 * decided server-side from the log rather than from what the button thought it
 * was showing, so two fast clicks - or the same click arriving twice - settle
 * on one answer instead of leaving a stuck face.
 */
export async function toggleReaction(
  slug: string,
  id: string,
  emote: number,
): Promise<ActionResult<void>> {
  const parsed = reactSchema.safeParse({ id, emote })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Unknown emote' }
  }

  return dispatch(
    slug,
    parsed.data.id,
    (actorId) => ({ type: 'ToggleReaction', actorId, emote: parsed.data.emote }),
    { guard: 'anyone' },
  )
}
