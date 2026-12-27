'use server'

import {
  goalPositionSchema,
  goalSizeSchema,
  goalKindSchema,
  type LoungeGoalCommand,
} from '@/domain/lounge/goal-commands'
import {
  clearWorldSpawnFor,
  dispatchFor,
  type GoalResult,
  placeGoalFor,
  prepareFor,
  setWorldSpawnFor,
} from '@/domain/lounge/goal-dispatch'
import { requireTenant } from '@/lib/tenant'
import { z } from 'zod'

/**
 * Commands for the goals in a world.
 *
 * One stream per goal, so these look like the image actions rather than the block
 * ones: load, fold, decide, append, against a single aggregate. Resizing a goal
 * is one event, not a rewritten wall.
 *
 * Like every other action that touches the world, none of these revalidate the
 * page. The lounge is a live canvas and re-rendering the route would throw away
 * the WebGL context - the client applies the change optimistically and there is
 * nothing to fetch back.
 *
 * Placing a goal is *building*, and follows exactly the rule building follows:
 * the space has to be in creative mode, and a member who cannot place a block
 * cannot place a goal either. A goal that could be moved during a match would be
 * a goal somebody could move while a shot was in the air.
 */

/*
 * No `export type { GoalResult }` here, though it would read naturally: Next's
 * 'use server' transform registers every export of this file as an action, the
 * re-export included, and the type-only import it points at is erased - so the
 * module threw `GoalResult is not defined` on load and took down every page
 * that imported it (battle, lounge). Take the type from goal-dispatch.
 */

const goalIdSchema = z.object({ id: z.string().uuid() })


/*
 * The rules - the write gate, the world, the building mode, the projection run
 * - live in `goal-dispatch.ts`, which the phone's routes call with a bearer
 * context. These two are the cookie door to the same functions.
 */
async function prepare(slug: string, worldId: string | undefined) {
  return prepareFor(await requireTenant(slug), worldId)
}

async function dispatch(
  slug: string,
  worldId: string | undefined,
  streamId: string,
  makeCommand: (worldId: string) => LoungeGoalCommand,
): Promise<GoalResult> {
  return dispatchFor(await requireTenant(slug), worldId, streamId, makeCommand)
}

/**
 * Stand a new goal in the world.
 *
 * The id is minted here rather than by the client, for the same reason an image's
 * is: the stream id has to exist before the first event is written, and it is not
 * something a browser should get to choose.
 *
 * The cap is checked against the read model rather than in the decider, because
 * the decider sees one goal's stream and "how many goals does this world have" is
 * a question about all of them. That makes it racy in principle - two people
 * placing the last goal at the same instant could both pass - and the
 * consequence is a world with one goal more than the cap, which the query above
 * is written to survive. The alternative is a per-world aggregate that exists
 * only to count, which is a lot of machinery to make an off-by-one impossible.
 */
export async function placeGoal(
  slug: string,
  input: {
    kind: string
    x: number
    y: number
    z: number
    width?: number
    height?: number
    facing?: number
  },
  worldId?: string,
): Promise<GoalResult> {
  return placeGoalFor(await requireTenant(slug), input, worldId)
}

export async function moveGoal(
  slug: string,
  input: { id: string; x: number; y: number; z: number },
  worldId?: string,
): Promise<GoalResult> {
  const parsed = goalPositionSchema.and(goalIdSchema).safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid position' }
  }

  const { id, ...cell } = parsed.data
  return dispatch(slug, worldId, id, () => ({ type: 'MoveGoal', ...cell }))
}

/**
 * Make the mouth bigger or smaller.
 *
 * The thing the build picker's goal panel is for. Whole cells only, so a goal
 * stays lined up with whatever was built around it.
 */
export async function resizeGoal(
  slug: string,
  input: { id: string; width: number; height: number },
  worldId?: string,
): Promise<GoalResult> {
  const parsed = goalSizeSchema.and(goalIdSchema).safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid size' }
  }

  const { id, width, height } = parsed.data
  return dispatch(slug, worldId, id, () => ({ type: 'ResizeGoal', width, height }))
}

/** Turn it. `facing` is quarter turns; the decider wraps out-of-range values. */
export async function rotateGoal(
  slug: string,
  input: { id: string; facing: number },
  worldId?: string,
): Promise<GoalResult> {
  const parsed = z
    .object({ facing: z.number().int() })
    .and(goalIdSchema)
    .safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid rotation' }
  }

  return dispatch(slug, worldId, parsed.data.id, () => ({
    type: 'RotateGoal',
    facing: parsed.data.facing,
  }))
}

/** Hand it to the other side, or re-mark it as something else. */
export async function setGoalTeam(
  slug: string,
  input: { id: string; kind: string },
  worldId?: string,
): Promise<GoalResult> {
  const parsed = z
    .object({ kind: goalKindSchema })
    .and(goalIdSchema)
    .safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid mark' }
  }

  return dispatch(slug, worldId, parsed.data.id, () => ({
    type: 'SetGoalTeam',
    kind: parsed.data.kind,
  }))
}

export async function removeGoal(
  slug: string,
  id: string,
  worldId?: string,
): Promise<GoalResult> {
  const parsed = goalIdSchema.safeParse({ id })
  if (!parsed.success) return { ok: false, error: 'Invalid goal id' }

  return dispatch(slug, worldId, parsed.data.id, () => ({ type: 'RemoveGoal' }))
}

/**
 * Where people come in.
 *
 * A row rather than a stream, deliberately, and unlike everything else in this
 * file. A goal has a lifecycle - it is placed, moved, resized, reassigned and
 * taken away, and each of those refers to the same object over time, which is
 * what earns it an event stream. A spawn point has none of that: there is one
 * per world, it is a pair of numbers, and "it used to be over there" is not a
 * fact anybody has ever wanted back. `world_spawns` already existed for exactly
 * this shape - see 20260907000000_world_spawns.sql - and was only ever written
 * by a world import, which is why standing in a lounge there was no way to say
 * where the door was.
 *
 * Owner and admin only, which is the table's own policy and not a check made
 * here. Where somebody arrives is a property of the room rather than a piece of
 * building, so a member with the build flag does not get to move it - the same
 * split the room's own settings already make.
 */
export async function setWorldSpawn(
  slug: string,
  input: { x: number; z: number; y?: number },
  worldId?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  return setWorldSpawnFor(await requireTenant(slug), input, worldId)
}

/** Back to the middle, which is what every world did before doors existed. */
export async function clearWorldSpawn(
  slug: string,
  worldId?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  return clearWorldSpawnFor(await requireTenant(slug), worldId)
}

/**
 * Whether the arrival ring is drawn on the floor of this world.
 *
 * A property of the room and not of the browser looking at it. It began as a
 * localStorage flag, which was wrong twice over: an owner who tidied the chalk
 * away had tidied it away only for themselves, and the same owner on a phone
 * found it back again. How a room looks belongs to the room.
 *
 * Its own action rather than a field on `setWorldSpawn`, because the two are
 * pressed at different moments - the position is set once by walking somewhere,
 * the ring is turned off afterwards when the building is done - and folding them
 * together would mean a visibility toggle that also had to know a position.
 *
 * Refuses when there is no door to describe. That is not a limitation to work
 * around: with no row people arrive in the middle of the world by default, there
 * is no placed spawn, and the ring is not drawn at all - so there is nothing for
 * this to say. The picker only offers the switch once a spawn exists.
 */
export async function setWorldSpawnRing(
  slug: string,
  visible: boolean,
  worldId?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const prepared = await prepare(slug, worldId)
  if (!prepared.ok) return prepared

  const { data, error } = await prepared.supabase
    .from('world_spawns')
    .update({ show_ring: visible })
    .eq('world_id', prepared.worldId)
    .select('world_id')

  if (error) {
    return {
      ok: false,
      error: error.code === '42501'
        ? 'Only an owner or an admin can change the door'
        : 'Could not change the ring. Try again.',
    }
  }

  /**
   * No rows updated is not an error the database reports.
   *
   * RLS turns a forbidden update into zero rows rather than a refusal, and a
   * missing row looks identical. Both mean the switch did nothing, and a switch
   * that flips back on the next load with no explanation is the worst of the
   * three outcomes - so it is said out loud.
   */
  if (!data || data.length === 0) {
    return { ok: false, error: 'There is no door here to change. Place one first.' }
  }

  return { ok: true }
}
