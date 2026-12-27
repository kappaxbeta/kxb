import 'server-only'

import { randomUUID } from 'node:crypto'
import type { z } from 'zod'
import { priceOfThing } from '@/domain/thingiverse/blueprint'
import { chargeFor } from '@/domain/thingiverse/charge'
import type { Asker } from '@/domain/thingiverse/commands'
import { thingiverseProjection } from '@/domain/thingiverse/projection'
import { countThings } from '@/domain/thingiverse/queries'
import { thingDecider } from '@/domain/thingiverse/thing-aggregate'
import {
  type summonThingSchema,
  type ThingCommand,
  toPlace,
} from '@/domain/thingiverse/thing-commands'
import { executeCommand } from '@/es/command'
import { ConcurrencyError, DomainError } from '@/es/errors'
import { runProjection } from '@/es/projection'
import { hasRole, type TenantContext, thingiverseOpen, writeBlockedReason } from '@/lib/tenant'

/*
 * ---------------------------------------------------------------------------
 * Two doors, one copy
 * ---------------------------------------------------------------------------
 * Summoning and dismissing, lifted out of `actions.ts` the way
 * `battlefields/dispatch.ts` was: the web's server actions resolve a context
 * from the cookie and the phone's routes under /api/m/v1 resolve one from a
 * bearer token, and both then run these. The rest of the shelf's verbs stay in
 * `actions.ts` until a phone needs them.
 */

export type DispatchResult = { ok: true; id: string } | { ok: false; error: string }

export function toResult(error: unknown): { ok: false; error: string } {
  if (error instanceof DomainError) return { ok: false, error: error.message }
  if (error instanceof ConcurrencyError) {
    return { ok: false, error: 'Someone else changed that. Try again.' }
  }
  throw error
}

/**
 * Write access, the feature, and who the caller is to a blueprint.
 *
 * The feature's own gate, here as well as on every surface.
 *
 * It was only on the surfaces, and a gate that lives only where the button is
 * drawn is not a gate: a server action is a POST endpoint, its id is in the
 * client bundle of every page in the space, and "the flag is off" was enforced
 * by not drawing a link to it.
 *
 * Two gates once, flag and `xo` tier, and `thingiverseOpen` is now the whole of
 * it - the tier stopped being half of the answer when the free plan grew rooms
 * and places to summon into. See the helper for that argument.
 *
 * A refusal rather than `notFound()`, which is what the pages use. The pages
 * are answering "does this URL exist for you" and the honest answer there is
 * no. This is answering a control somebody pressed, and every other refusal
 * comes back as a sentence the panel can show - a thrown navigation error out
 * of a server action lands as an unexplained failure in a rail.
 */
export function prepareFor(context: TenantContext) {
  const blocked = writeBlockedReason(context)
  if (blocked) return { ok: false as const, error: blocked }

  if (!thingiverseOpen(context)) {
    return { ok: false as const, error: 'The thingiverse is not open in this space.' }
  }

  return {
    ok: true as const,
    supabase: context.supabase,
    tenantId: context.tenant.id,
    userId: context.user.id,
    /*
      For the quota, which is a fact about the plan rather than about the
      request. Read off the context the caller already has rather than through
      `tenantLimit`'s extra round trip.
    */
    tier: context.tenant.tier,
    by: {
      actorId: context.user.id,
      admin: hasRole(context, ['owner', 'admin']),
    } satisfies Asker,
  }
}

export async function dispatchThingFor(
  context: TenantContext,
  streamId: string,
  command: ThingCommand,
): Promise<DispatchResult> {
  const prepared = prepareFor(context)
  if (!prepared.ok) return prepared

  const { supabase, tenantId, userId } = prepared

  try {
    await executeCommand({
      supabase,
      decider: thingDecider,
      tenantId,
      streamId,
      command,
      metadata: { actorId: userId },
    })
  } catch (error) {
    return toResult(error)
  }

  await runProjection(supabase, thingiverseProjection, tenantId)
  return { ok: true, id: streamId }
}

/**
 * Summon one, into a world.
 *
 * The count is read before the command so the decider can refuse the
 * sixty-fifth - see `SummonThing.standing`. It is read *after* `prepareFor`, so
 * a guest or an archived space is refused before the database is asked
 * anything.
 *
 * Paid for before it exists, and the order is the whole reason: a summon that
 * appeared and *then* asked for coins would be a thing standing in a room
 * somebody could not afford, and taking it away again is a worse moment than
 * never drawing it. A free blueprint - which is almost all of them -
 * short-circuits inside `chargeFor` without a command or a round trip through
 * the decider.
 *
 * Not transactional with the summon, and it cannot be: they are two aggregates
 * with two streams. The failure that leaves is a charge with no thing, which is
 * the right way round of the two - a refund is a conversation, and a free bench
 * is a hole in a shop.
 */
export async function summonThingFor(
  context: TenantContext,
  input: z.output<typeof summonThingSchema>,
): Promise<DispatchResult> {
  const prepared = prepareFor(context)
  if (!prepared.ok) return prepared

  const world = input.worldId ?? prepared.tenantId
  const standing = await countThings(prepared.supabase, prepared.tenantId, world)

  const paid = await chargeFor(context, input.blueprintId, (spec) => ({
    on: 'thing',
    cost: priceOfThing(spec),
  }))
  if (!paid.ok) return { ok: false, error: paid.error }

  return dispatchThingFor(context, randomUUID(), { type: 'SummonThing', ...input, standing })
}

export function dismissThingFor(context: TenantContext, id: string): Promise<DispatchResult> {
  return dispatchThingFor(context, id, { type: 'DismissThing' })
}

/**
 * Put a standing thing somewhere else, turned or resized - each its own
 * command, as the log keeps them, and only the ones that change anything.
 *
 * The place is *measured* (a phone's drag, in floats), so it goes through
 * `toPlace` like every other measured write.
 */
export async function placeThingFor(
  context: TenantContext,
  thing: { id: string; x: number; y: number; z: number; facing: number; scale: number },
  want: { at?: { x: number; y: number; z: number }; facing?: number; scale?: number },
): Promise<DispatchResult> {
  const commands: ThingCommand[] = []

  const at = want.at && toPlace(want.at)
  if (at && (at.x !== thing.x || at.y !== thing.y || at.z !== thing.z)) {
    commands.push({ type: 'MoveThing', ...at })
  }
  if (want.facing !== undefined && want.facing !== thing.facing) {
    commands.push({ type: 'TurnThing', facing: want.facing })
  }
  if (want.scale !== undefined && want.scale !== thing.scale) {
    commands.push({ type: 'ScaleThing', scale: Math.round(want.scale * 100) / 100 })
  }

  for (const command of commands) {
    const result = await dispatchThingFor(context, thing.id, command)
    if (!result.ok) return result
  }
  return { ok: true, id: thing.id }
}
