import 'server-only'
import { randomUUID } from 'node:crypto'
import { battlefieldDecider } from '@/domain/battlefields/aggregate'
import { battlefieldsProjection } from '@/domain/battlefields/projection'
import { clearWorld, MAX_COPY_BLOCKS, writeBlocks } from '@/domain/lounge/copy'
import { loungeGoalDecider } from '@/domain/lounge/goal-aggregate'
import { listGoals } from '@/domain/lounge/goal-queries'
import { findRoom } from '@/domain/rooms/queries'
import { toBlocks } from '@/domain/worlds/blocks'
import { findWorld, recordWorldUse } from '@/domain/worlds/queries'
import { executeCommand } from '@/es/command'
import { ConcurrencyError, DomainError } from '@/es/errors'
import { runProjection } from '@/es/projection'
import { hasRole, type TenantContext, writeBlockedReason } from '@/lib/tenant'

export type AddWorldResult =
  | { ok: true; worldId: string; blocks: number; props: number; clipped: number }
  | { ok: false; error: string }

/**
 * Stand a published (community) world up in a space, on a context the caller
 * already resolved - as a new battlefield, or, given a room, straight into
 * that room. The web's `addWorldToSpace` (the catalogue's "Add to space") and
 * the phone's world loader both come through here; the reasoning for every
 * step - why a battlefield is the default, why the room is proven, why it is
 * lossy and says so - is on `addWorldToSpace` in ./actions.ts.
 *
 * `id` arrives already validated as a uuid. Needs the space's `worlds` and
 * `battle` features, an owner or admin, and a writable space.
 */
export async function addWorldFor(
  context: TenantContext,
  id: string,
  /** Load into this open room instead of a fresh battlefield. Omitted makes one. */
  targetRoomId?: string,
): Promise<AddWorldResult> {
  if (!context.features.worlds || !context.features.battle) {
    return { ok: false, error: 'This space cannot take worlds from the catalogue' }
  }

  const blocked = writeBlockedReason(context)
  if (blocked) return { ok: false, error: blocked }

  // The same pair that may make a battlefield any other way, and the same
  // pair that manages a room - see `guard` in domain/rooms/actions.ts.
  if (!hasRole(context, ['owner', 'admin'])) {
    return { ok: false, error: 'Only an owner or admin can add a world to this space' }
  }

  const { supabase, tenant, user } = context

  // Proven this tenant's own and open before anything is written - `findRoom`
  // filters closed rooms out already, so a hit here is both.
  if (targetRoomId) {
    const room = await findRoom(supabase, targetRoomId)
    if (!room || room.tenantId !== tenant.id) {
      return { ok: false, error: 'Room not found' }
    }
  }

  const source = await findWorld(supabase, id)
  if (!source) return { ok: false, error: 'No such world' }

  const { blocks, props, clipped, lift } = toBlocks(source.document)

  if (blocks.length === 0) {
    return {
      ok: false,
      error:
        'Nothing in this world can be stood on — it is all props, and a walkable world needs blocks',
    }
  }
  if (blocks.length > MAX_COPY_BLOCKS) {
    return {
      ok: false,
      error: `That is ${blocks.length.toLocaleString()} blocks — too much to copy in one go`,
    }
  }

  let worldId: string

  if (targetRoomId) {
    // The room already exists - nothing to create, and nothing to revert if a
    // later step fails. Cleared first, unlike a fresh battlefield: a room
    // already has whatever was built in it, and every other "replace this
    // world" action here clears before it writes.
    worldId = targetRoomId
    await clearWorld(supabase, tenant.id, worldId, user.id)

    /*
     * And the goals it already had, which `clearWorld` does not touch - they
     * are a different aggregate, one stream per goal (see `copyGoals`). A
     * fresh battlefield has none, which is why this never had to happen
     * before; a room that has been played in does, and leaving them would
     * strand the old pitch's goalposts in the middle of the new world.
     * Removed before the source's marks are stood below, so this cannot
     * delete the ones it is about to place.
     */
    for (const goal of await listGoals(supabase, tenant.id, worldId)) {
      await executeCommand({
        supabase,
        decider: loungeGoalDecider,
        tenantId: tenant.id,
        streamId: goal.id,
        command: { type: 'RemoveGoal' },
        metadata: { actorId: user.id },
      })
    }
  } else {
    worldId = randomUUID()

    try {
      await executeCommand({
        supabase,
        decider: battlefieldDecider,
        tenantId: tenant.id,
        // A battlefield's stream id is its world id.
        streamId: worldId,
        command: {
          type: 'CreateBattlefield',
          actorId: user.id,
          name: source.name,
          visibility: 'space',
        },
        metadata: { actorId: user.id },
      })
    } catch (error) {
      if (error instanceof DomainError) return { ok: false, error: error.message }
      if (error instanceof ConcurrencyError) {
        return { ok: false, error: 'That world was being added elsewhere. Try again.' }
      }
      throw error
    }

    await runProjection(supabase, battlefieldsProjection, tenant.id)
  }

  try {
    await writeBlocks(supabase, tenant.id, worldId, user.id, blocks)
  } catch (error) {
    // The destination is left standing rather than unwound - a battlefield is
    // visible and retirable even empty, and a room mid-copy is a room that was
    // already cleared, for the reason `saveWorldAsArena` gives: a half-copied
    // world that deleted itself is a save that vanished.
    return {
      ok: false,
      error: `${targetRoomId ? 'The room was cleared' : 'The battlefield was created'} but copying stopped: ${
        error instanceof Error ? error.message : 'unknown error'
      }`,
    }
  }

  /*
   * The goals and race marks, as real goals.
   *
   * This is what makes a published race playable rather than decorative: a
   * `finish` mark is the thing `reportFinish` checks somebody ran through, and
   * a match that ends on it is what credits the world back in the catalogue.
   *
   * One command per mark, which is why the document caps them at a dozen. Best
   * effort as a group: an arena that arrived without its goals is an arena
   * somebody can stand goals in, and refusing the whole copy over one of them
   * would throw away the blocks as well.
   */
  for (const mark of source.document.marks) {
    try {
      await executeCommand({
        supabase,
        decider: loungeGoalDecider,
        tenantId: tenant.id,
        // A fresh stream per mark: the copy is a new goal that happens to
        // match, not the same goal in two worlds - the rule `copyGoals`
        // follows.
        streamId: randomUUID(),
        command: {
          type: 'PlaceGoal',
          worldId,
          kind: mark.kind,
          // Lifted with the blocks, or a goal ends up buried in the floor of a
          // world that was raised to sit on y=0.
          x: mark.x,
          y: mark.y + lift,
          z: mark.z,
          width: mark.width,
          height: mark.height,
          facing: mark.facing,
        },
        metadata: { actorId: user.id },
      })
    } catch (error) {
      console.warn(
        `Could not stand a ${mark.kind} mark: ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
      )
    }
  }

  /*
   * Where this copy came from, so a match played on it can credit the world it
   * was built from. Best-effort like the spawn below: a copy that failed to
   * record its parent is a copy that never gets approved, not a broken one.
   */
  {
    const { error } = await supabase.from('world_copies').upsert({
      world_id: worldId,
      source_world_id: id,
      tenant_id: tenant.id,
    })
    if (error) console.warn(`Could not record where that world came from: ${error.message}`)
  }

  /*
   * The door travels with the world.
   *
   * After the blocks, and best-effort: a spawn that failed to write is people
   * arriving in the middle of a world that is otherwise entirely there, which
   * is the old behaviour rather than a broken copy. Lifted by the same amount
   * the blocks were, so it still points at the same place in the world.
   */
  if (source.document.spawn) {
    const { error } = await supabase.from('world_spawns').upsert({
      world_id: worldId,
      tenant_id: tenant.id,
      x: source.document.spawn.x,
      z: source.document.spawn.z,
    })
    if (error) console.warn(`Could not carry the spawn point over: ${error.message}`)
  }

  // Counted after the blocks have landed, so the number is arrivals rather than
  // attempts - which is what makes it worth sorting the catalogue by.
  await recordWorldUse(supabase, id)

  return { ok: true, worldId, blocks: blocks.length, props, clipped }
}
