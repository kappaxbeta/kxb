import { NextResponse } from 'next/server'
import { tenantDecider } from '@/domain/tenants/aggregate'
import { executeCommand } from '@/es/command'
import { ConcurrencyError, DomainError } from '@/es/errors'
import { apiError, requireBearerUser } from '@/lib/mobile/auth'
import { resolveTenant } from '@/lib/tenant'

/**
 * Archiving a space - the web's Archive button on the members page
 * (`archiveTenant`), for the phone.
 *
 * There is no deleting a space, on either door, and that is the domain's
 * answer rather than this route's: `ArchiveTenant` takes it out of everybody's
 * list and makes it read-only, but the stream and everything built in it are
 * kept, for the same reason closing an account is a tombstone and not a
 * delete. Owners only - the decider says so, with its own sentence.
 *
 * Resolved like `leave` next door, not through `requireBearerTenant`: whether
 * the space may be *used* from the app is not a reason it cannot be put away.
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
      command: { type: 'ArchiveTenant', actorId: user.id },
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
