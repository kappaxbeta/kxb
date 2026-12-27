import 'server-only'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { loungeGoalDecider } from '@/domain/lounge/goal-aggregate'
import { type LoungeGoalCommand, placeGoalSchema } from '@/domain/lounge/goal-commands'
import { MAX_GOALS_PER_WORLD } from '@/domain/lounge/goal-events'
import { loungeGoalsProjection } from '@/domain/lounge/goal-projection'
import { countGoals } from '@/domain/lounge/goal-queries'
import { buildMode, resolveWorld } from '@/domain/lounge/world-access'
import { executeCommand } from '@/es/command'
import { ConcurrencyError, DomainError } from '@/es/errors'
import { runProjection } from '@/es/projection'
import { type TenantContext, writeBlockedReason } from '@/lib/tenant'

/**
 * Goals and the world's door, on whatever context the caller resolved.
 *
 * Lifted out of `goal-actions.ts` so the web's server actions (context from a
 * cookie) and the phone's routes under /api/m/v1 (context from a bearer token)
 * run one set of rules - the split `board/dispatch.ts` and `tasks/dispatch.ts`
 * made for the same reason. The actions keep their names and signatures and
 * now only resolve the context and call in here.
 */

export type GoalResult = { ok: true; id: string } | { ok: false; error: string }

/**
 * A spawn cell.
 *
 * Whole cells, and bounded to the same reach a goal is placed within. Integers
 * because `arrivalCell` adds whole-cell offsets to it and `surfaceAt` looks up
 * the column by its cell - a spawn on a half block would put the ring between
 * two columns and the arrivals on neither.
 */
export const spawnSchema = z.object({
  x: z.number().int().min(-512).max(512),
  z: z.number().int().min(-512).max(512),
  /**
   * The surface it was set on, and the only optional part of a door.
   *
   * Bounded well above and a little below the reach of the other two: a world
   * has far less height than width, and a door under the floor is a typo
   * rather than a place. Optional because a caller that does not know the
   * height - a world import, an older client - should still be able to set a
   * door, and gets the arrival every spawn had before heights existed.
   */
  y: z.number().int().min(-64).max(512).optional(),
})

function toResult(error: unknown): { ok: false; error: string } {
  if (error instanceof DomainError) return { ok: false, error: error.message }
  if (error instanceof ConcurrencyError) {
    return { ok: false, error: 'Someone else changed that goal. Try again.' }
  }
  throw error
}

/**
 * Membership, write access, and the creative-mode gate.
 *
 * The mode check asks whichever mode governs the world being edited - the
 * tenant's column for the lounge, the room's own for a room - and asks nothing
 * of a battlefield, which is edited from the creative tools regardless of what
 * mode anything else is in because it is not a room anybody is standing in. See
 * `buildMode`, which is the one copy of that rule.
 */
export async function prepareFor(context: TenantContext, worldId: string | undefined) {
  const blocked = writeBlockedReason(context)
  if (blocked) return { ok: false as const, error: blocked }

  const tenantId = context.tenant.id
  const world = await resolveWorld(context.supabase, tenantId, worldId)
  if (!world.ok) return world

  const blockedByMode = buildMode(world, context.tenant.loungeMode)
  if (blockedByMode) return { ok: false as const, error: blockedByMode }

  return {
    ok: true as const,
    supabase: context.supabase,
    tenantId,
    worldId: world.worldId,
    userId: context.user.id,
  }
}

export async function dispatchFor(
  context: TenantContext,
  worldId: string | undefined,
  streamId: string,
  makeCommand: (worldId: string) => LoungeGoalCommand,
): Promise<GoalResult> {
  const prepared = await prepareFor(context, worldId)
  if (!prepared.ok) return prepared

  const { supabase, tenantId, userId } = prepared

  try {
    await executeCommand({
      supabase,
      decider: loungeGoalDecider,
      tenantId,
      streamId,
      command: makeCommand(prepared.worldId),
      metadata: { actorId: userId },
    })
  } catch (error) {
    return toResult(error)
  }

  await runProjection(supabase, loungeGoalsProjection, tenantId)
  return { ok: true, id: streamId }
}

/** A new mark, refused past MAX_GOALS_PER_WORLD. */
export async function placeGoalFor(
  context: TenantContext,
  input: unknown,
  worldId: string | undefined,
): Promise<GoalResult> {
  const parsed = placeGoalSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid goal' }
  }

  const prepared = await prepareFor(context, worldId)
  if (!prepared.ok) return prepared

  const existing = await countGoals(prepared.supabase, prepared.tenantId, prepared.worldId)
  if (existing >= MAX_GOALS_PER_WORLD) {
    return { ok: false, error: `A world holds ${MAX_GOALS_PER_WORLD} marks` }
  }

  return dispatchFor(context, worldId, randomUUID(), (world) => ({
    type: 'PlaceGoal',
    worldId: world,
    ...parsed.data,
  }))
}

export async function setWorldSpawnFor(
  context: TenantContext,
  input: unknown,
  worldId: string | undefined,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = spawnSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid spot' }
  }

  const prepared = await prepareFor(context, worldId)
  if (!prepared.ok) return prepared

  const { error } = await prepared.supabase.from('world_spawns').upsert({
    world_id: prepared.worldId,
    tenant_id: prepared.tenantId,
    x: parsed.data.x,
    z: parsed.data.z,
    y: parsed.data.y ?? null,
  })

  if (error) {
    return {
      ok: false,
      error: error.code === '42501'
        ? 'Only an owner or an admin can move the door'
        : 'Could not move the door. Try again.',
    }
  }

  return { ok: true }
}

export async function clearWorldSpawnFor(
  context: TenantContext,
  worldId: string | undefined,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const prepared = await prepareFor(context, worldId)
  if (!prepared.ok) return prepared

  const { error } = await prepared.supabase
    .from('world_spawns')
    .delete()
    .eq('world_id', prepared.worldId)

  if (error) {
    return {
      ok: false,
      error: error.code === '42501'
        ? 'Only an owner or an admin can move the door'
        : 'Could not clear the door. Try again.',
    }
  }

  return { ok: true }
}
