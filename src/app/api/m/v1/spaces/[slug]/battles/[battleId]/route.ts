import { NextResponse } from 'next/server'
import type { BattleResponse } from '@kxb/api'
import { battleIdSchema } from '@/domain/battle/commands'
import { battlesProjection } from '@/domain/battle/projection'
import { findBattle } from '@/domain/battle/queries'
import { runProjection } from '@/es/projection'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'
import { opensLevels, playableInApp, toBattleMatch } from '@/lib/mobile/battle-match'
import { xpNames } from '@/lib/mobile/xp-names'

/**
 * One match as it stands, polled by the app's match room.
 *
 * The phone's copy of `GET /api/t/[slug]/battle/[battleId]`, which the web's
 * room polls for the same reason: the roster, the score and the whistle change
 * on other people's commands, and the read model is the one place that has
 * all of them. A running match stays readable even where new ones are
 * switched off - see `battleOpen`.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string; battleId: string }> },
) {
  const { slug, battleId } = await params

  if (!battleIdSchema.safeParse({ battleId }).success) {
    return apiError('notFound', 404, 'No such match.')
  }

  const door = await requireBearerTenant(request, slug, { guests: true })
  if (!door.ok) return door.response
  if (!door.context.features.battle) return apiError('notFound', 404, 'This space has no battles.')

  const { supabase, tenant, user } = door.context

  await runProjection(supabase, battlesProjection, tenant.id)

  const battle = await findBattle(supabase, battleId)
  if (!battle) return apiError('notFound', 404, 'No such match.')
  if (!playableInApp(battle, opensLevels(request))) {
    return apiError('blocked', 403, 'That match is played inside an XP. Open it on the web.')
  }

  const levelNames = battle.xpId ? await xpNames(supabase, [battle.xpId]) : undefined
  const body: BattleResponse = { battle: toBattleMatch(battle, undefined, levelNames), me: user.id }
  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}
