import 'server-only'
import { tenantDecider } from '@/domain/tenants/aggregate'
import type { TenantCommand } from '@/domain/tenants/commands'
import { executeCommand } from '@/es/command'
import { ConcurrencyError, DomainError } from '@/es/errors'
import type { TenantContext } from '@/lib/tenant'

export type TenantCommandResult = { ok: true } | { ok: false; error: string }

/**
 * One command against a space, for a caller whose membership is already
 * proven - by `requireTenant` on the web, by `requireBearerTenant` on the
 * phone.
 *
 * The machinery every door shares, kept apart from the commands that pass
 * through it (see AGENTS.md, "the machinery is not the feature"). The actor is
 * stamped from the context and nothing the client sends can influence it; the
 * decider then does the actual permission check against the log, so a member
 * asking to remove somebody gets the decider's own sentence back, not a 404.
 */
export async function runTenantCommand(
  context: TenantContext,
  build: (actorId: string) => TenantCommand,
): Promise<TenantCommandResult> {
  const { supabase, tenant, user } = context
  try {
    await executeCommand({
      supabase,
      decider: tenantDecider,
      tenantId: tenant.id,
      // A tenant's stream id is its tenant id.
      streamId: tenant.id,
      command: build(user.id),
      metadata: { actorId: user.id },
    })
  } catch (error) {
    if (error instanceof DomainError) return { ok: false, error: error.message }
    if (error instanceof ConcurrencyError) {
      return { ok: false, error: 'This space was changed elsewhere. Please try again.' }
    }
    throw error
  }
  return { ok: true }
}
