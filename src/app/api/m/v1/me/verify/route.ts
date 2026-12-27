import { NextResponse } from 'next/server'
import { emailVerified } from '@/domain/profile/email-verification'
import { sendVerificationLink } from '@/domain/profile/verification-mail'
import { apiError, requireBearerUser } from '@/lib/mobile/auth'

/**
 * Resend - the phone's "confirm your address" screen asking for another link.
 *
 * The web's `resendVerification`, for a bearer token: the same mail through the
 * same function, landing on the same `/auth/confirm` that records the address
 * as proven. The phone then reads `verified` off `/me` again.
 *
 * GoTrue's own limits apply (one mail a minute per address, and a server-wide
 * hourly ceiling), and their refusals come back as a sentence about waiting.
 */
export async function POST(request: Request) {
  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  const { user } = auth

  if (user.is_anonymous || !user.email) {
    return apiError('blocked', 403, 'This account has no email address to confirm.')
  }

  // Nothing to send, and saying so is kinder than a second mail.
  if (emailVerified(user)) {
    return new NextResponse(null, { status: 204, headers: { 'cache-control': 'no-store' } })
  }

  const sent = await sendVerificationLink(user.email)
  if (!sent.ok) return apiError('blocked', 429, sent.error)

  return new NextResponse(null, { status: 204, headers: { 'cache-control': 'no-store' } })
}
