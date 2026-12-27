import { NextResponse } from 'next/server'
import { readVisitorsFor } from '@/domain/guests/visitors'
import { requireBearerTenant } from '@/lib/mobile/auth'

/**
 * The door: links handed out, people inside on them, knocks, bans.
 *
 * The phone's Visitors screen, behind the Invite button in its top bar. Guests
 * are refused at the door (`guests: false`) - somebody on a link has no claim on
 * the list of who else holds one. What a member may see beyond that is decided
 * in `readVisitorsFor`, by the same roles the web's rail asks.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  return NextResponse.json(await readVisitorsFor(door.context), {
    headers: { 'cache-control': 'no-store' },
  })
}
