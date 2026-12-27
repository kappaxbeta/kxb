import { NextResponse } from 'next/server'
import { revokeGuestLinkFor } from '@/domain/guests/hosting'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * Kill one link, and show everybody it let in the door.
 *
 * Revoked rather than deleted - the row stays in the list saying it is dead,
 * which is the record of who was given a way in. `revokeGuestLinkFor` carries
 * the whole of it, including the half-failure where the link died and the
 * guests could not be removed, which arrives here as a refusal so the phone
 * says so instead of drawing an empty room that is not empty.
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ slug: string; linkId: string }> },
) {
  const { slug, linkId } = await params

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const result = await revokeGuestLinkFor(door.context, linkId)
  if (!result.ok) return apiError('blocked', 403, result.error)

  return new NextResponse(null, { status: 204, headers: { 'cache-control': 'no-store' } })
}
