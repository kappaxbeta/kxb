import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { type BoardPost, type BoardResponse, newPostSchema } from '@kxb/api'
import { dispatchBoard } from '@/domain/board/dispatch'
import { boardProjection } from '@/domain/board/projection'
import { type BoardAuthor, listBoardPosts } from '@/domain/board/queries'
import { avatarOf, readProfileAvatars } from '@/domain/profile/avatar-queries'
import { listMembers } from '@/domain/tenants/queries'
import { runProjection } from '@/es/projection'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'
import { canWrite, hasRole } from '@/lib/tenant'

/**
 * The board - the notices on a space's front page, which is what the web's
 * dashboard *is* now (`src/app/t/[slug]/page.tsx`: masthead, pinwall, shelf).
 *
 * GET reads the same twenty the web shows, pinned first, with the same author
 * lookup: every member of the space, so somebody who reacted and has since
 * left still has a name. Guests at an event may read it, as on the web.
 *
 * POST publishes a plain notice - words and a pin. Attaching a picture or a
 * scene happens in the studio on the web, next to the thing being attached;
 * the phone does not offer it. The rules are `dispatchBoard`'s, the same ones
 * the web's server action runs.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const door = await requireBearerTenant(request, slug, { guests: 'event', surface: 'board' })
  if (!door.ok) return door.response

  const { supabase, tenant, user } = door.context

  // Catch up first, as the web page does: the notice somebody needs to read
  // was almost certainly written by somebody else.
  await runProjection(supabase, boardProjection, tenant.id)

  const members = await listMembers(supabase, tenant.id)
  const avatars = await readProfileAvatars(
    supabase,
    members.map((member) => member.userId),
  )
  const people = new Map<string, BoardAuthor>(
    members.map((member) => [
      member.userId,
      { name: member.username, avatar: avatarOf(avatars, member.userId) },
    ]),
  )

  const posts = await listBoardPosts(supabase, tenant.id, user.id, people)

  const body: BoardResponse = {
    posts: posts.map(
      (post): BoardPost => ({
        id: post.id,
        body: post.body,
        pinned: post.pinned,
        author: post.author,
        createdAt: post.createdAt,
        edited: post.edited,
        image: post.image,
        scene: post.scene?.name ?? null,
        reactions: post.reactions.map((reaction) => ({
          emote: reaction.emote,
          count: reaction.by.length,
          mine: reaction.mine,
        })),
        mine: post.mine,
      }),
    ),
    canPost: hasRole(door.context, ['owner', 'admin']) && canWrite(door.context),
    canReact: canWrite(door.context),
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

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

  const parsed = newPostSchema.safeParse(payload)
  if (!parsed.success) {
    return apiError('invalid', 400, parsed.error.issues[0]?.message ?? 'Write something first.')
  }

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  // Minted here, never sent: it is the stream id, so it is known before the write.
  const id = randomUUID()

  const result = await dispatchBoard(
    door.context,
    id,
    (actorId, admin) => ({
      type: 'PublishPost',
      actorId,
      body: parsed.data.body,
      pinned: admin ? (parsed.data.pinned ?? false) : false,
      sceneId: null,
      imageSlug: null,
      ink: null,
    }),
    { guard: 'admin' },
  )

  if (!result.ok) return apiError('blocked', 403, result.error)

  return NextResponse.json({ id }, { status: 201 })
}
