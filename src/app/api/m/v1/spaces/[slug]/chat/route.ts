import { NextResponse } from 'next/server'
import { chatQuerySchema, sayBodySchema, type ChatResponse, type SayResponse } from '@kxb/api'
import { readSpaceChat, sayInSpace } from '@/domain/chat/say'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * The conversation, read and written.
 *
 * ---------------------------------------------------------------------------
 * Both verbs against one path
 * ---------------------------------------------------------------------------
 * A GET reads a room's scrollback and a POST says something into it. That is
 * the honest shape - the web app reaches the same two operations through Server
 * Actions because it is a browser inside a WebGL canvas, and a phone has no
 * Server Actions and no canvas to protect.
 *
 * Neither verb re-implements anything. `readSpaceChat` and `sayInSpace` are the
 * same functions `src/domain/chat/actions.ts` calls, so the gates - chat being
 * on, a guest being refused, the author's name being resolved server-side
 * rather than accepted from the client - are asked once for both front doors.
 * The only thing this file decides is how a refusal looks on the wire.
 *
 * ---------------------------------------------------------------------------
 * The lounge is an absent parameter
 * ---------------------------------------------------------------------------
 * Messages said outside a room carry a null `room_id`. A query string cannot
 * carry null, so the app omits `roomId` for the lounge and the schema reads the
 * absence as one. A POST body *can* carry null and does, so a client that
 * forgot the field sends `null` rather than the string `"null"` - which is the
 * bug the nullish schema in `commands.ts` exists to make impossible.
 */

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const url = new URL(request.url)
  const query = chatQuerySchema.safeParse({
    roomId: url.searchParams.get('roomId') ?? undefined,
    limit: url.searchParams.get('limit') ?? undefined,
  })

  if (!query.success) {
    return apiError('invalid', 400, 'That is not a room this space could have.')
  }

  const door = await requireBearerTenant(request, slug)
  if (!door.ok) return door.response

  const read = await readSpaceChat(
    door.context,
    query.data.roomId ?? null,
    query.data.limit,
  )

  /**
   * A refusal from the domain is a 403, not a 404.
   *
   * The difference from the door above matters: 404 is "there is nothing here
   * for you", which must stay indistinguishable from a space that does not
   * exist. This is "you are in the right place and this space has its chat
   * switched off", which is a sentence the app should show as written.
   */
  if (!read.ok) return apiError('blocked', 403, read.error)

  const body: ChatResponse = { messages: read.data }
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

  const parsed = sayBodySchema.safeParse(payload)
  if (!parsed.success) {
    /**
     * Bounded on the wire before the command sees it, and the command bounds it
     * again. Not redundant: this one keeps a four-megabyte paste from being
     * parsed, projected and refused, and the domain's one is the rule.
     */
    return apiError('invalid', 400, parsed.error.issues[0]?.message ?? 'Say something first.')
  }

  const door = await requireBearerTenant(request, slug)
  if (!door.ok) return door.response

  const said = await sayInSpace(door.context, parsed.data.body, parsed.data.roomId ?? null)

  // Every refusal `sayInSpace` returns is a sentence written for a person -
  // chat is off, a guest cannot post, the space is shut. All of them are 403
  // and all of them are shown as written.
  if (!said.ok) return apiError('blocked', 403, said.error)

  const body: SayResponse = { message: said.data }
  return NextResponse.json(body, {
    status: 201,
    headers: { 'cache-control': 'no-store' },
  })
}
