import 'server-only'
import { tenantDecider } from '@/domain/tenants/aggregate'
import { isSpaceCapability } from '@/domain/tenants/events'
import { executeCommand } from '@/es/command'
import { ConcurrencyError, DomainError } from '@/es/errors'
import type { TenantContext } from '@/lib/tenant'

/**
 * Switch one of a space's capabilities - glitch, stamina, the room options -
 * on whatever context the caller resolved.
 *
 * The same `SetSpaceCapability` command the web's rail switches send through
 * `setSpaceCapability` / `setGlitch` in `actions.ts`; the decider is what
 * refuses anybody who does not run the space, on both doors. Here for the
 * phone's room settings (`PATCH /api/m/v1/spaces/[slug]`).
 */
export async function setCapabilityFor(
  context: TenantContext,
  capability: string,
  enabled: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isSpaceCapability(capability)) return { ok: false, error: 'Unknown capability' }

  try {
    await executeCommand({
      supabase: context.supabase,
      decider: tenantDecider,
      tenantId: context.tenant.id,
      streamId: context.tenant.id,
      command: { type: 'SetSpaceCapability', actorId: context.user.id, capability, enabled },
      metadata: { actorId: context.user.id },
    })
  } catch (error) {
    if (error instanceof DomainError) return { ok: false, error: error.message }
    if (error instanceof ConcurrencyError) return { ok: false, error: 'The space changed elsewhere. Try again.' }
    throw error
  }
  return { ok: true }
}
