import { NextResponse } from 'next/server'
import { newVisitorLinkSchema, type MintedLinkResponse } from '@kxb/api'
import { createGuestLinkFor } from '@/domain/guests/hosting'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * Mint a guest link from the phone - the top bar's Invite, for an owner or admin.
 *
 * Always into the lounge: the phone has no destination picker, and the one
 * destination worth a button of its own - this match - is `../match-invite`,
 * which any member may use. The rules, the code and the collision retry are
 * `createGuestLinkFor`, the very function the web's rail calls.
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
    payload = {}
  }

  const parsed = newVisitorLinkSchema.safeParse(payload)
  if (!parsed.success) {
    return apiError('invalid', 400, parsed.error.issues[0]?.message ?? 'That link does not parse.')
  }

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  // A room is named by id on the wire and by slug in a link's path - the web's
  // `/t/:space/rooms/:room`, which `guestArrival` confines to this space. A room
  // that is not this space's reads as nothing, and the link refused.
  const { roomId, ...rest } = parsed.data
  let destination: string | null = null
  if (roomId) {
    const { data: room } = await door.context.supabase
      .from('rooms_read_model')
      .select('slug')
      .eq('tenant_id', door.context.tenant.id)
      .eq('room_id', roomId)
      .maybeSingle()
    if (!room) return apiError('invalid', 400, 'No such room here.')
    destination = `/t/${door.context.tenant.slug}/rooms/${room.slug}`
  }

  const minted = await createGuestLinkFor(door.context, {
    ...rest,
    maxUses: rest.maxUses ?? null,
    destination,
  })
  if (!minted.ok) return apiError('blocked', 403, minted.error)

  const body: MintedLinkResponse = { url: minted.url, code: minted.code }
  return NextResponse.json(body, { status: 201, headers: { 'cache-control': 'no-store' } })
}
