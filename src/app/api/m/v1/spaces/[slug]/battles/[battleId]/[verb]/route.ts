import { NextResponse } from 'next/server'
import {
  BATTLE_VERBS,
  battleDefeatSchema,
  battleGoalSchema,
  battleJoinSchema,
  battleReadySchema,
  type BattleVerb,
} from '@kxb/api'
import {
  callFullTimeFor,
  cancelBattleFor,
  joinBattleFor,
  leaveBattleFor,
  reportDefeatFor,
  reportFinishFor,
  reportGoalFor,
  setReadyFor,
  startBattleFor,
  startRematchFor,
  wantRematchFor,
  type BattleResult,
} from '@/domain/battle/dispatch'
import type { TenantContext } from '@/lib/tenant'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * Everything a player does to a match, one verb per path segment.
 *
 * One file rather than eleven because the eleven would be the same twenty
 * lines - parse, resolve the door, call the web's own function, map the
 * answer - and the table below is the only part that differs. Each verb runs
 * the exact function the web's server action runs (see
 * `src/domain/battle/dispatch.ts`), so "who may start", "only your own
 * defeat" and "a knockout in football writes nothing" are decided once.
 *
 * Guests are admitted, as on the web: picking a side is what a guest link is
 * for. Refusals are statuses, never redirects - see `requireBearerTenant`.
 */

type Handler = (context: TenantContext, battleId: string, body: unknown) => Promise<BattleResult | 'invalid'>

const HANDLERS: Record<BattleVerb, Handler> = {
  join: async (context, battleId, body) => {
    const parsed = battleJoinSchema.safeParse(body)
    return parsed.success ? joinBattleFor(context, battleId, parsed.data.side) : 'invalid'
  },
  leave: (context, battleId) => leaveBattleFor(context, battleId),
  ready: async (context, battleId, body) => {
    const parsed = battleReadySchema.safeParse(body)
    return parsed.success ? setReadyFor(context, battleId, parsed.data.ready) : 'invalid'
  },
  start: (context, battleId) => startBattleFor(context, battleId),
  goal: async (context, battleId, body) => {
    const parsed = battleGoalSchema.safeParse(body)
    return parsed.success ? reportGoalFor(context, battleId, parsed.data) : 'invalid'
  },
  'full-time': (context, battleId) => callFullTimeFor(context, battleId),
  finish: (context, battleId) => reportFinishFor(context, battleId),
  defeat: async (context, battleId, body) => {
    const parsed = battleDefeatSchema.safeParse(body)
    return parsed.success ? reportDefeatFor(context, battleId, parsed.data.by) : 'invalid'
  },
  rematch: (context, battleId) => wantRematchFor(context, battleId),
  again: (context, battleId) => startRematchFor(context, battleId),
  cancel: (context, battleId) => cancelBattleFor(context, battleId),
}

function isVerb(value: string): value is BattleVerb {
  return (BATTLE_VERBS as readonly string[]).includes(value)
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string; battleId: string; verb: string }> },
) {
  const { slug, battleId, verb } = await params
  if (!isVerb(verb)) return apiError('notFound', 404, 'No such thing to do to a match.')

  // A verb with nothing to say may send no body at all.
  let body: unknown = {}
  const text = await request.text()
  if (text) {
    try {
      body = JSON.parse(text)
    } catch {
      return apiError('invalid', 400, 'That request body was not JSON.')
    }
  }

  const door = await requireBearerTenant(request, slug, { guests: true })
  if (!door.ok) return door.response
  if (!door.context.features.battle) return apiError('notFound', 404, 'This space has no battles.')

  const result = await HANDLERS[verb](door.context, battleId, body)
  if (result === 'invalid') return apiError('invalid', 400, 'That is not what that verb takes.')
  if (!result.ok) return apiError('blocked', 403, result.error)

  return NextResponse.json({ battleId: result.battleId })
}
