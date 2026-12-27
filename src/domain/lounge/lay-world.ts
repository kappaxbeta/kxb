import 'server-only'
import type { Goal } from '@/domain/lounge/goal-events'
import { layTemplate } from '@/domain/lounge/lay-template'
import { findTemplate } from '@/domain/lounge/templates'
import { buildMode, resolveWorld } from '@/domain/lounge/world-access'
import { ConcurrencyError, DomainError } from '@/es/errors'
import { type TenantContext, writeBlockedReason } from '@/lib/tenant'

export type LayWorldResult =
  | { ok: true; applied: number; goals: Goal[] }
  | { ok: false; error: string }

/**
 * Wipe a world and lay one of the catalogue's grounds in it - the grass flats,
 * the club, the pitch - on a context the caller already resolved.
 *
 * The web's `applyWorldTemplate` (the World tab in a room's builder) and the
 * phone's `POST /api/m/v1/spaces/[slug]/world/[worldId]` both come through
 * here, so who may do it and when it is refused live once:
 *
 *   - an owner or admin only, for the lounge and a named world alike - it
 *     destroys every member's work at once, so it is not a member's call;
 *   - not while the space cannot be written to (billing);
 *   - not while the world is in battle mode, because replacing the floor
 *     everybody is fighting on is exactly the interruption the mode prevents.
 *
 * `templateId` arrives from a client, so an unknown one is an ordinary refusal
 * - the catalogue is the allowlist. `worldId` undefined is the space's lounge.
 */
export async function layWorldFor(
  context: TenantContext,
  templateId: string,
  worldId: string | undefined,
): Promise<LayWorldResult> {
  const template = findTemplate(templateId)
  if (!template) return { ok: false, error: 'No such world template' }

  const blocked = writeBlockedReason(context)
  if (blocked) return { ok: false, error: blocked }

  const { supabase, tenant, user } = context
  if (tenant.role !== 'owner' && tenant.role !== 'admin') {
    return { ok: false, error: 'Only an owner or admin can rebuild this world' }
  }

  const world = await resolveWorld(supabase, tenant.id, worldId)
  if (!world.ok) return world

  const blockedByMode = buildMode(world, tenant.loungeMode)
  if (blockedByMode) return { ok: false, error: blockedByMode }

  try {
    const laid = await layTemplate(supabase, tenant.id, world.worldId, user.id, template)
    return { ok: true, applied: laid.applied, goals: laid.goals }
  } catch (error) {
    if (error instanceof DomainError) return { ok: false, error: error.message }
    if (error instanceof ConcurrencyError) {
      return { ok: false, error: `Someone was building while “${template.name}” was being laid. Try again.` }
    }
    throw error
  }
}
