import { NextResponse } from 'next/server'
import { tenantDecider } from '@/domain/tenants/aggregate'
import { executeCommand } from '@/es/command'
import { ConcurrencyError, DomainError } from '@/es/errors'
import { apiError, requireBearerUser } from '@/lib/mobile/auth'
import { resolveTenant } from '@/lib/tenant'

/**
 * Walking out of a space - the web's Leave button (`leaveTenant`), for the
 * phone.
 *
 * Resolved with `resolveTenant` rather than `requireBearerTenant`, and that is
 * the one deliberate difference from the routes beside it: those refuse a
 * space whose `mobile_api` flag is off, and that flag decides whether a space
 * can be *used* from the app. Leaving is not using it. Like answering an
 * invitation, it is something you do to your own membership, and a switch on
 * the space must not be what keeps somebody in it.
 *
 * The decider still has the last word: the last owner is refused, as on the
 * web, with its own sentence.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  const resolved = await resolveTenant(auth.supabase, auth.user, slug, {})
  if (!resolved.ok) return apiError('notFound', 404, 'No such space.')

  const { supabase, tenant, user } = resolved.context

  try {
    await executeCommand({
      supabase,
      decider: tenantDecider,
      tenantId: tenant.id,
      // A tenant's stream id is its tenant id.
      streamId: tenant.id,
      command: { type: 'LeaveTenant', actorId: user.id },
      metadata: { actorId: user.id },
    })
  } catch (error) {
    if (error instanceof DomainError) return apiError('blocked', 403, error.message)
    if (error instanceof ConcurrencyError) {
      return apiError('blocked', 409, 'That changed elsewhere. Try again.')
    }
    throw error
  }

  return new NextResponse(null, { status: 204, headers: { 'cache-control': 'no-store' } })
}
