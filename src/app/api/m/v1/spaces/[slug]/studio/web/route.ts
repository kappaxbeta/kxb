import { findBattle } from '@/domain/battle/queries'
import { resolveForMagazine } from '@/domain/magazine/shelf'
import { findRoomBySlug } from '@/domain/rooms/queries'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'
import { requireStudioReader } from '@/lib/mobile/studio-door'
import { webPageAddress } from '@/lib/mobile/web-page'
import { answerWithNext, openWebSession } from '@/lib/mobile/web-session'
import { battleOpen, thingiversePageOpen, xpOpen } from '@/lib/tenant'
import { webStudioSchema } from '@kxb/api'

/**
 * The app's sign-in, handed to a page of the space inside a WebView - the
 * studio, the battle lobby, the café, the Thingiverse, one match, one room, or one level. (Under
 * `studio/` because the studio was first; the others go through the same door, each behind its own gate.)
 *
 * See `packages/api/src/contract/web-studio.ts` for why this exists. The steps:
 *
 * 1. **The same door as every studio route.** The bearer token is checked by
 *    `requireStudioReader` - a member of this space, the app allowed here, the
 *    studio switched on. Nothing past this line runs for anybody else.
 * 2. **A new web session for that person.** The service role mints a one-time
 *    sign-in link for the account's own address and this route spends it at
 *    once, server-side, through the cookie client - which writes the new
 *    session's cookies onto this response. No mail is sent and the link never
 *    leaves the server. The app's own session is untouched.
 * 3. **A redirect into the studio,** to a path this route builds itself. The
 *    request names no address, so this cannot be used to send anybody
 *    anywhere else.
 *
 * Not through `/auth/confirm`, deliberately: that route records the address as
 * *verified* when a link is spent, which is true of a link somebody opened from
 * their inbox and not of one this server minted.
 *
 * POST only, and only with the `Authorization` header - never a token in the
 * body or the address. A cross-site page cannot attach that header without a
 * CORS preflight, which this route does not answer, so another site cannot use
 * it to sign a visitor in to an account of its choosing. The app's own call
 * comes from a page on this origin, where no preflight is needed.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  // The body first, because it says which page - and each page has its own gate.
  const raw = await request.text()
  let fields: unknown = {}
  try {
    fields = raw ? JSON.parse(raw) : {}
  } catch {
    fields = Object.fromEntries(new URLSearchParams(raw))
  }
  const parsed = webStudioSchema.safeParse(fields)
  if (!parsed.success) return apiError('invalid', 400, 'That is not a page of this space.')
  const page = parsed.data.page ?? 'studio'

  // The same gate each page uses on the web: the studio's door for the
  // studio, `battleOpen` - our flag and the space's switch - for battle, and
  // the `cafe` flag for the café, the one `openHomesteadFrame` checks and the
  // one the space detail's `homestead` reports to the app's menu.
  //
  // Members only for the café, though the web page admits event guests: the
  // app has no guest sign-in, and a homestead is founded by a member.
  const door =
    page === 'studio'
      ? await requireStudioReader(request, slug)
      : await requireBearerTenant(request, slug, {
          // A guest link is for playing: the web lets one into a match, a room
          // and a level, so the app does too. The other pages are a member's.
          guests: page === 'match' || page === 'room' || page === 'play',
        })
  if (!door.ok) return door.response
  if (page === 'battle' && !battleOpen(door.context)) {
    return apiError('notFound', 404, 'This space has no battles.')
  }
  if (page === 'cafe' && !door.context.features.cafe) {
    return apiError('notFound', 404, 'This space has no café.')
  }
  if (page === 'thingiverse' && !thingiversePageOpen(door.context)) {
    return apiError('notFound', 404, 'This space has no Thingiverse.')
  }

  /*
   * A match, a room and a level are looked up before a session is opened: "no
   * such match" belongs on the app's own screen, as a sentence, rather than as
   * the site's 404 drawn inside it. Reading through the caller's own client is
   * the permission check as well - one they may not see is one that is not
   * there. Everything past that (a full room, a round under way, a door with a
   * price) is the page's to say, and it already does.
   *
   * `features.battle` and not `battleOpen` for a match: one already running can
   * be finished where new ones are switched off, as everywhere else.
   */
  const { supabase, tenant, features } = door.context
  if (page === 'match') {
    const battle =
      features.battle && parsed.data.battleId
        ? await findBattle(supabase, parsed.data.battleId)
        : null
    if (!battle) return apiError('notFound', 404, 'No such match.')
  }
  if (page === 'room') {
    const room =
      features.lounge && parsed.data.room
        ? await findRoomBySlug(supabase, tenant.id, parsed.data.room)
        : null
    if (!room) return apiError('notFound', 404, 'No such room.')
  }
  if (page === 'play') {
    // `resolveForMagazine` answers "may this space play that" without reading
    // the level itself, which the page is about to do anyway.
    const level =
      xpOpen(door.context) && parsed.data.level
        ? await resolveForMagazine(supabase, tenant.id, parsed.data.level)
        : null
    if (!level) return apiError('notFound', 404, 'No such level.')
  }

  const next = webPageAddress(slug, parsed.data)
  if (!next) return apiError('invalid', 400, 'That is not a page of this space.')

  const refused = await openWebSession(door.context.user)
  if (refused) return refused

  return answerWithNext(request, next)
}
