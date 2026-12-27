import 'server-only'
import { boardDecider } from '@/domain/board/aggregate'
import type { BoardCommand } from '@/domain/board/commands'
import { boardProjection } from '@/domain/board/projection'
import { executeCommand } from '@/es/command'
import { ConcurrencyError, DomainError } from '@/es/errors'
import { runProjection } from '@/es/projection'
import { hasRole, writeBlockedReason, type TenantContext } from '@/lib/tenant'

/**
 * Every board command, through one door - now reachable through two.
 *
 * Lifted out of `actions.ts` so the web's server actions (context from a
 * cookie) and the phone's routes under /api/m/v1 (context from a bearer
 * token) run one set of rules. The guard, the write gate and the projection
 * run are the same for both - the split `tasks/dispatch.ts` made for the same
 * reason - and each door adds only its own afterwards: the web revalidates a
 * path, the phone has no cache to bust.
 *
 * `guard` names the four authorities this surface has, because "admin or not"
 * stopped being the whole story once a scene could be pinned from the studio.
 * Announcing something to the space is still admin work, and so is deciding
 * what sits at the top of the board. Showing the room what you just made is
 * not - that is the same act as reacting, one size up. All four still go
 * through the same membership and billing checks, so a lapsed space is as
 * read-only for a face as it is for a notice.
 *
 *   admin         - an announcement, and pinning anything to the top.
 *   member        - anybody who may write here at all: a scene or a picture,
 *                   from one of the studios.
 *   authorOrAdmin - taking your own notice back down, or an admin taking down
 *                   anybody's.
 *   anyone        - a face on somebody else's notice.
 *
 * The role check lives here rather than in the decider because the decider has
 * no way to know it. Roles are state of the *tenant* stream, and a board post
 * is its own stream; asking the decider to enforce it would mean loading a
 * second aggregate on every reaction to re-derive something the tenant context
 * already resolved on the way in.
 *
 * Authorship is the one exception, and it is read from the read model rather
 * than from the aggregate: the decider has no author field on purpose - see the
 * note on `BoardPostState` - and giving it one to answer a permission question
 * would put a role decision inside a stream that cannot see roles.
 */
export type BoardGuard = 'admin' | 'member' | 'authorOrAdmin' | 'anyone'

export type BoardResult = { ok: true } | { ok: false; error: string }

export async function dispatchBoard(
  context: TenantContext,
  streamId: string,
  build: (actorId: string, admin: boolean) => BoardCommand,
  { guard }: { guard: BoardGuard },
): Promise<BoardResult> {
  const { user, supabase, tenant } = context

  const blocked = writeBlockedReason(context)
  if (blocked) {
    return { ok: false, error: blocked }
  }

  const admin = hasRole(context, ['owner', 'admin'])

  if (guard === 'admin' && !admin) {
    return { ok: false, error: 'Only admins can post to the board' }
  }

  if (guard === 'member' && !hasRole(context, ['owner', 'admin', 'member'])) {
    return { ok: false, error: 'You cannot post to this board' }
  }

  if (guard === 'authorOrAdmin' && !admin) {
    const { data } = await supabase
      .from('board_posts_read_model')
      .select('created_by')
      .eq('tenant_id', tenant.id)
      .eq('id', streamId)
      .maybeSingle()

    // A notice nobody can find and one somebody else wrote get the same
    // answer, for the reason every other lookup here gives: a refusal that
    // distinguishes them tells a stranger which ids exist.
    if (!data || data.created_by !== user.id) {
      return { ok: false, error: 'That notice is not yours' }
    }
  }

  const command = build(user.id, admin)

  try {
    await executeCommand({
      supabase,
      decider: boardDecider,
      tenantId: tenant.id,
      streamId,
      command,
      metadata: { actorId: user.id },
    })
  } catch (error) {
    if (error instanceof DomainError) return { ok: false, error: error.message }
    if (error instanceof ConcurrencyError) {
      return { ok: false, error: 'That notice changed while you were writing. Please try again.' }
    }
    throw error
  }

  await runProjection(supabase, boardProjection, tenant.id)
  return { ok: true }
}
