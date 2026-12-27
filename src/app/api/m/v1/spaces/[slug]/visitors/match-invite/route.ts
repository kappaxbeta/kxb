import { NextResponse } from 'next/server'
import { matchInviteSchema, type MintedLinkResponse } from '@kxb/api'
import { inviteToMatchFor } from '@/domain/guests/match-invite'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * A day-long link into one match, which any member may make.
 *
 * The narrow door - see `match-invite.ts` for every limit that makes it safe to
 * hand to a member: this match only, still on, a day, and taken back with the
 * match. Under `visitors` rather than `battles` because what it mints is a
 * guest link, and it shows up in the owner's Visitors list like any other.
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

  const parsed = matchInviteSchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'Which match?')

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const minted = await inviteToMatchFor(door.context, parsed.data.battleId)
  if (!minted.ok) return apiError('blocked', 403, minted.error)

  const body: MintedLinkResponse = { url: minted.url, code: minted.code }
  return NextResponse.json(body, { status: 201, headers: { 'cache-control': 'no-store' } })
}
