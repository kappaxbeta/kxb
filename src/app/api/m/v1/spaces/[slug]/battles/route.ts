import { NextResponse } from 'next/server'
import { newBattleSchema, type BattleArena, type BattleGround, type BattlesResponse } from '@kxb/api'
import { createBattleFor } from '@/domain/battle/dispatch'
import { funnyMatchName } from '@/domain/battle/match-names'
import { ensureTemplateWorldFor } from '@/domain/battlefields/dispatch'
import { templateWorldId } from '@/domain/battlefields/template-worlds'
import { WORLD_TEMPLATES } from '@/domain/lounge/templates'
import { battlesProjection } from '@/domain/battle/projection'
import { countRunningBattles, listBattles } from '@/domain/battle/queries'
import { closeStaleBattles } from '@/domain/battle/sweep'
import { listBattlefields } from '@/domain/battlefields/queries'
import { battlefieldsProjection } from '@/domain/battlefields/projection'
import { hasRoomFor } from '@/domain/billing/quota'
import { runProjection } from '@/es/projection'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'
import { opensLevels, playableInApp, toBattleMatch } from '@/lib/mobile/battle-match'
import { xpNames } from '@/lib/mobile/xp-names'
import { battleOpen, hasRole, writeBlockedReason } from '@/lib/tenant'

/**
 * The battle lobby, for the app: what is running, what just finished, where a
 * new match could be played, and whether one may be started now.
 *
 * The web hub's reads (`src/app/t/[slug]/battle/page.tsx`) in the same order -
 * catch the projections up, let the day-later sweep close what nobody came
 * back to, then list. Matches fought in a level are left out for an app that
 * cannot open one. See `opensLevels`.
 *
 * Guests are let in, as on the web: a battle is the one thing a guest link is
 * for, and a guest's writes are still refused where the web refuses them.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const door = await requireBearerTenant(request, slug, { guests: true })
  if (!door.ok) return door.response

  const context = door.context
  // `notFound` on the web, a 404 here: a link is not a permission, and a
  // sentence explaining what the screen would have been is an advertisement.
  if (!context.features.battle || !battleOpen(context)) {
    return apiError('notFound', 404, 'This space has no battles.')
  }

  const { supabase, tenant } = context

  await runProjection(supabase, battlesProjection, tenant.id)
  await runProjection(supabase, battlefieldsProjection, tenant.id)
  try {
    await closeStaleBattles(supabase, tenant.id)
  } catch {
    // The sweep is a backstop; a lobby that failed to read because it could
    // not tidy up would be worse than one showing yesterday's room.
  }

  const [running, recent, fields, count] = await Promise.all([
    listBattles(supabase, tenant.id, ['open', 'live']),
    listBattles(supabase, tenant.id, ['ended', 'cancelled'], 8),
    listBattlefields(supabase, tenant.id),
    countRunningBattles(supabase, tenant.id),
  ])

  const blocked = writeBlockedReason(context, { guestsAllowed: true })
  const { allowed, limit } = await hasRoomFor(supabase, tenant.id, tenant.tier, 'matches', count)

  // A catalogue ground this space already stood up lives at a derived id;
  // it is offered as that ground, not a second time under "yours".
  const standing = new Set(WORLD_TEMPLATES.map((template) => templateWorldId(tenant.id, template.id)))
  const arenas: BattleArena[] = [
    { worldId: tenant.id, name: tenant.name, lounge: true },
    // Only this space's own grounds. A borrowed public arena is read through
    // the space that built it, which the phone's world route does not do yet.
    ...fields
      .filter((field) => field.tenantId === tenant.id && !standing.has(field.worldId))
      .map((field) => ({ worldId: field.worldId, name: field.name, lounge: false })),
  ]

  // The web wizard's own list, in its order and words - see `WORLD_TEMPLATES`.
  const grounds: BattleGround[] = WORLD_TEMPLATES.map((template) => ({
    id: template.id,
    name: template.name,
    blurb: template.blurb,
    football: template.football,
    race: template.race ?? false,
  }))

  // Every ground this space has a name for, template copies included.
  const worldNames = new Map<string, string>([[tenant.id, 'The lounge']])
  for (const field of fields) worldNames.set(field.worldId, field.name)

  const levels = opensLevels(request)
  const playable = (view: (typeof running)[number]) => playableInApp(view, levels)
  const levelNames = await xpNames(
    supabase,
    [...running, ...recent].filter(playable).flatMap((view) => (view.xpId ? [view.xpId] : [])),
  )
  const wire = (view: (typeof running)[number]) => toBattleMatch(view, worldNames, levelNames)

  const body: BattlesResponse = {
    running: running.filter(playable).map(wire),
    recent: recent.filter(playable).map(wire),
    arenas,
    grounds,
    // The wizard's "Another one" walks these, so it costs no round trip.
    names: Array.from({ length: 8 }, () => funnyMatchName()),
    canMakeWorlds: blocked === null && hasRole(context, ['owner', 'admin']),
    canStart: blocked === null && allowed,
    cannotStart:
      blocked ??
      (allowed
        ? null
        : limit === 0
          ? 'This space cannot hold any matches.'
          : `This space already has ${limit} matches running. Finish one first.`),
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

/**
 * Start a new match, on a piece of ground or inside a level. `createBattleFor`
 * is the web's own create - the plan's ceiling, the battlefield checks, the ban
 * list, whether this space may open that level at all.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }

  const parsed = newBattleSchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'That is not a match.')

  const door = await requireBearerTenant(request, slug, { guests: true })
  if (!door.ok) return door.response
  if (!door.context.features.battle) return apiError('notFound', 404, 'This space has no battles.')

  const { name, mode, worldId, groundId, xpId, football, race } = parsed.data
  if (worldId && groundId) return apiError('invalid', 400, 'A match is on a world or a ground, not both.')
  if (xpId && (worldId || groundId || football || race)) {
    return apiError('invalid', 400, 'A level brings its own ground and its own rules.')
  }

  // The lounge is sent as no world at all, which is how the web sends it. A
  // catalogue ground is stood up first - once per space, the web wizard's
  // `ensureTemplateWorld` - and then it is a world like any other.
  let world = worldId && worldId !== door.context.tenant.id ? worldId : undefined
  if (groundId) {
    const ground = await ensureTemplateWorldFor(door.context, groundId)
    if (!ground.ok) return apiError('blocked', 403, ground.error)
    world = ground.worldId
  }

  const result = await createBattleFor(door.context, name, mode, world, football, race, xpId)
  if (!result.ok) return apiError('blocked', 403, result.error)

  return NextResponse.json({ battleId: result.battleId }, { status: 201 })
}
