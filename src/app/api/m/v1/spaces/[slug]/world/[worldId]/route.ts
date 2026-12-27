import { NextResponse } from 'next/server'
import { modelUrl as skinUrl } from '@kxb/xp/packs'
import { layWorldSchema, type WorldResponse, type WorldThing } from '@kxb/api'
import { type BlueprintSpec, seatClip } from '@/domain/thingiverse/blueprint'
import { drivable } from '@/domain/thingiverse/vehicle'
import { seatHeading } from '@/domain/thingiverse/seat-facing'
import { seatOf } from '@/app/world/lounge/_sim/seats'
import { seatThings } from '@/app/world/lounge/_sim/seat-things'
import { SEAT_BLOCK_IDS } from '@/domain/lounge/seat-blocks'
import { WORLD_EN } from '@/app/i18n/world'
import { DUMMY_LOOK } from '@/domain/lounge/avatars'
import { DEFAULT_MODEL, PALETTE, isBurning, modelUrl as blockUrl } from '@/domain/lounge/palette'
import { listBattlefields } from '@/domain/battlefields/queries'
import { layWorldFor } from '@/domain/lounge/lay-world'
import { loadArenaFor } from '@/domain/lounge/load-arena'
import { addWorldFor } from '@/domain/worlds/add-world'
import { listLoungeBlocks } from '@/domain/lounge/queries'
import { WORLD_TEMPLATES } from '@/domain/lounge/templates'
import { buildMode, resolveWorld } from '@/domain/lounge/world-access'
import { readUsernames } from '@/domain/profile/username-queries'
import { listThings } from '@/domain/thingiverse/queries'
import { thingiverseProjection } from '@/domain/thingiverse/projection'
import { findWorldSpawn } from '@/domain/worlds/queries'
import { runProjection } from '@/es/projection'
import { requireBearerTenant, apiError } from '@/lib/mobile/auth'
import { bodyForLook } from '@/lib/mobile/bodies'
import { listGoals } from '@/domain/lounge/goal-queries'
import { readLoungeLook } from '@/domain/skins/queries'
import { PHONE_KIT, thingLive, thingPieces } from '@/lib/mobile/thing-wire'
import { chatOpen, hasRole, mayCast, thingiverseOpen, writeBlockedReason } from '@/lib/tenant'

/**
 * One world, walkable: the phone's version of stepping inside.
 *
 * The doorway route next door answers what a room *is*; this answers what it
 * looks like from the floor - every block, where the door puts you, and the
 * body you stand in. It is the same trio the web's room page assembles for its
 * scene (`listLoungeBlocks`, `findWorldSpawn`, `readLookFor`), read through the
 * same functions, because a world that renders differently on a phone than on
 * a laptop is a bug report with a photo of two screens in it.
 *
 * `resolveWorld` is the gate, and it is the write path's gate on purpose. Its
 * job here is only the *naming* rule - a world id must be this tenant's lounge,
 * a room this space opened, or a battlefield it made - so a guessed uuid reads
 * as "no such space" rather than as somebody else's living room. Guests pass,
 * as everywhere on this API: every one of these worlds is one a guest can
 * already stand in with a browser.
 *
 * The failure sentences `resolveWorld` returns are for builders ("that room
 * has been closed") and are deliberately flattened to one 404 here: to a
 * reader, a closed room and a missing one are the same absence, and the line
 * this API draws everywhere is that a 404 confirms nothing.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string; worldId: string }> },
) {
  const { slug, worldId } = await params

  const door = await requireBearerTenant(request, slug)
  if (!door.ok) return door.response

  const { supabase, tenant, user } = door.context

  const world = await resolveWorld(supabase, tenant.id, worldId)
  if (!world.ok) return apiError('notFound', 404, 'No such world.')

  /**
   * The body this person chose to be seen in - one body, the same one every
   * desktop in the room draws.
   *
   * This used to be the animal and only ever the animal, on the argument that
   * the XP body belonged to levels and the phone could not run one. That held
   * while the phone walked alone. Once it joined the room's channel it made
   * one person two bodies: a desktop drew the XP body somebody had switched
   * on, and the phone walked them - and announced them - as their peep.
   *
   * `readLoungeLook` is the web lounge's own rule (`show_xp ? skin ?? dummy :
   * animal`, with a space's animal override underneath), so the two cannot
   * disagree. A skin costs the phone its file plus the two rig files that
   * animate it; that is the price of being the same person in both places.
   */
  const [blocks, spawn, look, goals] = await Promise.all([
    listLoungeBlocks(supabase, tenant.id, world.worldId),
    findWorldSpawn(supabase, world.worldId),
    readLoungeLook(supabase, user.is_anonymous ? null : user.id, tenant.id),
    // The marks, so the phone draws the goals and lines a game is played
    // around and its picker can list them. Two or three rows.
    listGoals(supabase, tenant.id, world.worldId),
  ])

  /**
   * Every model the blocks actually use, resolved to its file - and nothing
   * else. The whole palette would be a bigger map on every response for worlds
   * that mostly use six models, and the phone has no picker to stock.
   */
  const models: Record<string, string> = {}
  for (const block of blocks) {
    if (!(block.model in models)) models[block.model] = blockUrl(block.model)
  }

  /**
   * Building or sparring, resolved for this world: a room's own column, the
   * tenant's for the lounge. A battlefield has no mode of its own, and opened
   * as a world it is somewhere to *build* - the web edits battlefields from the
   * creative tools whatever anything else is doing (`buildMode` asks nothing of
   * one), and the phone now makes them too (its world tool, `/grounds`). It
   * used to read as battle, back when the phone could not make one and its
   * builder lived elsewhere. A match fought on one is unaffected: the phone's
   * match room draws every match in battle mode itself.
   */
  const mode =
    world.kind === 'room'
      ? (world.mode ?? 'creative')
      : world.kind === 'lounge'
        ? tenant.loungeMode
        : 'creative'

  /**
   * Whether the build buttons exist at all: the space's write gates (which
   * refuse a guest, an archived space), and the mode above. The edit endpoint
   * asks all of it again on every batch - this flag draws UI, it opens no
   * door.
   */
  const canBuild =
    writeBlockedReason(door.context) === null &&
    mode === 'creative' &&
    buildMode(world, tenant.loungeMode) === null

  // What a press of *place* lays, and therefore a file the renderer must hold
  // even in a world that does not use it yet.
  if (canBuild && !(DEFAULT_MODEL in models)) models[DEFAULT_MODEL] = blockUrl(DEFAULT_MODEL)

  /**
   * Whether the mode switch is offered.
   *
   * Owner or admin, and only where there is a mode to flip - a battlefield has
   * none. Note this is deliberately *not* gated on `canBuild`: flipping out of
   * battle mode is precisely what somebody does when they cannot build, and a
   * control that disappeared exactly when it was needed is the trap the web's
   * room page fell into when it hardcoded creative and left an owner standing
   * in a room with no way out of it.
   */
  const canSwitchMode =
    writeBlockedReason(door.context) === null &&
    hasRole(door.context, ['owner', 'admin']) &&
    world.kind !== 'battlefield'

  /**
   * Whether the ground picker is offered: `layWorldFor`'s own three rules
   * (owner or admin, a writable space, not in battle mode), asked here so the
   * phone draws the control only where the POST below would take it. The
   * POST asks them all again; this only decides what is drawn.
   */
  const runsIt = writeBlockedReason(door.context) === null && hasRole(door.context, ['owner', 'admin'])
  const canLay = runsIt && buildMode(world, tenant.loungeMode) === null

  /**
   * This space's own saved worlds, for the loader - the same list the web's
   * Worlds tab offers (`listBattlefields`, battle feature on). Not the world
   * being stood in: loading a world into itself is a no-op dressed as a wipe.
   */
  const arenas =
    runsIt && door.context.features.battle
      ? (await listBattlefields(supabase, tenant.id))
          .filter((one) => one.worldId !== world.worldId)
          .map((one) => ({ worldId: one.worldId, name: one.name }))
      : []

  /**
   * The body, resolved in the one place the bodies route resolves peers too.
   * A look `bodyForLook` refuses - which `readLoungeLook` should never return -
   * falls back to the guest's mannequin rather than to no body at all.
   */
  const wearing = bodyForLook(look) ?? bodyForLook(DUMMY_LOOK)!

  /**
   * The sparring dummy, only in battle - a dummy in a building room would be
   * furniture that bleeds. `dummy/Dummy` (`DUMMY_LOOK`) is the plain mannequin
   * every guest already stands in, resolved through the same `skinUrl` the
   * player's own skin body uses two lines above: it is a skin, drawn down the
   * skin path with `SkeletonUtils.clone`. Its one clip, `Idle_A`, lives in
   * `Rig_Medium_General.glb` - the rig file may already be among `clipFiles`
   * above when the player themself wears a skin, and the page is the one that
   * must not load it twice.
   */
  const sparring =
    mode === 'battle'
      ? {
          file: skinUrl(DUMMY_LOOK),
          clipFiles: ['/xp/packs/animation/Rig_Medium/Rig_Medium_General.glb'],
        }
      : null

  /**
   * Which models burn, off the palette's own `isBurning` - sent always, not
   * only in battle, because it is a fact about the palette rather than about
   * this room. The dummy's lava tick needs the same set a walking player's
   * damage already comes from.
   */
  const burning = PALETTE.filter(isBurning)

  /**
   * Which conversation this world opens onto.
   *
   * `chatOpen` is the space's own pair - our flag and their switch - asked
   * here rather than re-derived on the phone, and a battlefield is excluded
   * because it has no room row to hang a conversation on. The lounge's id is
   * spelled `null` on the wire, which is the convention every message in the
   * app already carries; a room's own id is its conversation.
   */
  const chat =
    chatOpen(door.context) && world.kind !== 'battlefield'
      ? { roomId: world.kind === 'lounge' ? null : world.worldId }
      : null

  /**
   * What is standing in this world.
   *
   * Gated by `thingiverseOpen` - the one rule every thingiverse surface asks,
   * which is the flag alone since the free tier grew rooms and XP places (see
   * its note in lib/tenant). This route used to spell the older pair itself,
   * `features.thingiverse && hasTier(context, 'xo')`, and kept it after the
   * rule moved on: a space below xo saw its blueprints standing in the lounge
   * on a desktop and an empty floor on a phone. Null when the flag is off: a
   * list that happens to be empty is a fact about the world, and null is a
   * fact about whether the question may be asked at all.
   *
   * The projection is folded first, as every reader of it must: a read model
   * is only as fresh as its last fold. Names are batched in one round trip
   * rather than one per thing, and an id with no row stays null instead of
   * becoming a guess.
   */
  let things: WorldThing[] | null = null
  if (thingiverseOpen(door.context)) {
    await runProjection(supabase, thingiverseProjection, tenant.id)
    const standing = await listThings(supabase, tenant.id, world.worldId, user.id)
    const names = await readUsernames(
      supabase,
      [...new Set(standing.flatMap((thing) => (thing.placedBy ? [thing.placedBy] : [])))],
    )
    things = standing.flatMap((thing) =>
      // A projection mid-replay points at a blueprint that has not folded
      // yet. Transient, and skipped rather than drawn with a guessed name.
      thing.blueprint
        ? [
            {
              name: thing.blueprint.name,
              by: thing.placedBy ? (names.get(thing.placedBy) ?? null) : null,
              // Where and what, so the phone draws it - see `WorldThing`.
              id: thing.id,
              x: thing.x,
              y: thing.y,
              z: thing.z,
              facing: thing.facing,
              scale: thing.scale,
              pieces: thingPieces(thing.blueprint.spec),
              ...thingLive(thing, thing.blueprint.spec),
              ...thingUse(thing, thing.blueprint.spec),
            },
          ]
        : [],
    )
  }

  /**
   * And the couch blocks, which are not the thingiverse's and so are not behind
   * its gate: a block anybody may lay is a block anybody may sit on. Handed
   * over as things with a `use` and no pieces - the phone draws the block
   * itself, and sits on a `WorldThing` without asking where it came from.
   */
  const couches = seatThings(blocks, (model) => WORLD_EN.picker.blocks[model] ?? model).map(
    (thing): WorldThing => ({
      name: thing.blueprint?.name ?? '',
      by: null,
      id: thing.id,
      x: thing.x,
      y: thing.y,
      z: thing.z,
      facing: thing.facing,
      scale: thing.scale,
      ...(thing.blueprint ? thingUse(thing, thing.blueprint.spec) : {}),
    }),
  )
  if (couches.length > 0) things = [...(things ?? []), ...couches]

  const body: WorldResponse = {
    world: {
      id: world.worldId,
      blocks,
      models,
      spawn: spawn ? { x: spawn.x, z: spawn.z, y: spawn.y } : null,
      goals,
      body: wearing,
      mode,
      canBuild,
      hold: DEFAULT_MODEL,
      seats: [...SEAT_BLOCK_IDS],
      sparring,
      burning,
      canSwitchMode,
      canLay,
      // To everybody who runs the space, even while they may not lay one -
      // in battle mode the phone shows the list greyed with the reason, rather
      // than a section that silently is not there.
      grounds: runsIt
        ? WORLD_TEMPLATES.map((one) => ({ id: one.id, name: one.name, blurb: one.blurb }))
        : [],
      arenas,
      community: runsIt && door.context.features.worlds && door.context.features.battle,
      chat,
      things,
      // The same door as building, where the thingiverse is open.
      canSummon: canBuild && thingiverseOpen(door.context),
      kit: PHONE_KIT,
      canCast: mayCast(door.context),
    },
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

/**
 * Replace this world, for the phone's Worlds tab: lay a catalogue ground
 * (`layWorldFor`, the builder's "Start a world"), load one of this space's
 * saved worlds (`loadArenaFor`), or bring one in from the community
 * (`addWorldFor`) - the web's own code each time, so who may and when it is
 * refused are the same sentences. The phone then reloads the world and tells
 * the room, which redraws it too.
 *
 * A community world goes straight into a room, as the catalogue's "load into
 * this room" does. Anywhere else (the lounge, a battlefield) it is first
 * stood up as one of the space's saved worlds - the catalogue's default, and
 * the only way it may enter a space - and then loaded from there.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string; worldId: string }> },
) {
  const { slug, worldId } = await params

  const payload = await request.json().catch(() => null)
  const parsed = layWorldSchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'Say which ground to lay.')

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const what = parsed.data
  // The lounge is "no world id" to the web's loaders, and they word their
  // refusals by it ("the lounge", not "this room").
  const target = worldId === door.context.tenant.id ? undefined : worldId
  let result: { ok: true } | { ok: false; error: string }
  if ('ground' in what) {
    result = await layWorldFor(door.context, what.ground, worldId)
  } else if ('arena' in what) {
    result = await loadArenaFor(door.context, what.arena, target)
  } else {
    const world = await resolveWorld(door.context.supabase, door.context.tenant.id, worldId)
    if (!world.ok) return apiError('notFound', 404, 'No such world.')
    if (world.kind === 'room') {
      result = await addWorldFor(door.context, what.community, world.worldId)
    } else {
      const added = await addWorldFor(door.context, what.community)
      result = added.ok ? await loadArenaFor(door.context, added.worldId, target) : added
    }
  }
  if (!result.ok) return apiError('blocked', 403, result.error)

  return NextResponse.json({ ok: true }, { headers: { 'cache-control': 'no-store' } })
}

/**
 * How a body sits on a thing, in the world's frame - see `WorldThing.use`.
 *
 * The web's own `seatOf` for every seat, so a phone and a desktop put the same
 * person on the same cushion, `seatClip` for what each one plays, and
 * `seatHeading` for which way they face while they do. Nothing
 * for a thing that drives: getting behind a wheel on a phone would be a body
 * pinned to a kart that never moves, which is worse than a kart you cannot get
 * into.
 */
function thingUse(
  thing: { x: number; y: number; z: number; facing: number; scale: number },
  spec: BlueprintSpec,
): Pick<WorldThing, 'use'> {
  const use = spec.use
  if (!use || drivable(spec)) return {}
  return {
    use: {
      enter: use.enter,
      leave: use.leave,
      seats: use.seats.map((seat, index) => {
        const at = seatOf(thing, use, index)
        return {
          x: round(at.x),
          y: round(at.y),
          z: round(at.z),
          clip: seatClip(use, index),
          // The web's own heading for this seat - see `WorldThing.use`.
          facing: seatHeading(thing, spec, seat),
        }
      }),
      ...(use.inputs.length > 0
        ? { inputs: use.inputs.map((input) => ({ label: input.label || input.clip, clip: input.clip })) }
        : {}),
    },
  }
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000
}
