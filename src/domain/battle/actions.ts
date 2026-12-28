'use server'

import {
  callFullTimeFor,
  cancelBattleFor,
  createBattleFor,
  joinBattleFor,
  leaveBattleFor,
  reportDefeatFor,
  reportFinishFor,
  reportGoalFor,
  restartBattleFor,
  setReadyFor,
  startBattleFor,
  startRematchFor,
  wantRematchFor,
  type BattleResult,
} from '@/domain/battle/dispatch'
import type {
  BattleMode,
  FootballSettings,
  RaceSettings,
  Side,
  Team,
  XpMatchRules,
} from '@/domain/battle/events'
import { fightable } from '@/domain/battle/xp-rules'
import { readShelf } from '@/domain/magazine/shelf'
import { battleOpen, requireFeature, requireTenant, xpOpen } from '@/lib/tenant'

/**
 * Running a match, from the browser.
 *
 * The rules - who may start, why you may only report your own defeat, which
 * tenant a battle's stream lives under, why guests are let in here - are in
 * `dispatch.ts` with the code they describe, which the phone's routes call
 * with a bearer context. These are the cookie door to the same functions:
 * resolve the space (guests admitted, as everywhere in this module), refuse a
 * space without battles the way every page does, and hand over.
 *
 * No `export type { BattleResult }` here, though it would read naturally - a
 * 'use server' file that re-exports throws on load in a production build. See
 * `src/lib/use-server-exports.test.ts`. Take the type from dispatch.ts.
 */

async function battleContext(slug: string) {
  const context = await requireTenant(slug, { guests: true })
  requireFeature(context, 'battle')
  return context
}

/*
  The match as it stands was a Server Action here, so the room would never have
  to call `router.refresh()` around a live WebGL canvas.

  It did not achieve that, and could not: an action that refreshes the session
  writes cookies, and Next answers a cookie-writing action by re-rendering the
  whole route it was called from. Polled every five seconds, that was the
  refresh the action existed to avoid, happening mid-fight.

  It is `GET /api/t/[slug]/battle/[battleId]` now, which is outside that
  protocol, and the route handler has the full note.
*/


export async function createBattle(
  slug: string,
  name: string,
  mode: BattleMode,
  worldId?: string,
  football?: FootballSettings,
  race?: RaceSettings,
  xpId?: string,
  xpRules?: XpMatchRules,
): Promise<BattleResult> {
  return createBattleFor(
    await battleContext(slug),
    name,
    mode,
    worldId,
    football,
    race,
    xpId,
    xpRules,
  )
}

export async function joinBattle(slug: string, battleId: string, side?: Side): Promise<BattleResult> {
  return joinBattleFor(await battleContext(slug), battleId, side)
}

export async function leaveBattle(slug: string, battleId: string): Promise<BattleResult> {
  return leaveBattleFor(await battleContext(slug), battleId)
}

export async function setReady(slug: string, battleId: string, ready: boolean): Promise<BattleResult> {
  return setReadyFor(await battleContext(slug), battleId, ready)
}

export async function startBattle(slug: string, battleId: string): Promise<BattleResult> {
  return startBattleFor(await battleContext(slug), battleId)
}

export async function reportGoal(
  slug: string,
  battleId: string,
  input: { id: string; side: Team; by?: string; ownGoal?: boolean },
): Promise<BattleResult> {
  return reportGoalFor(await battleContext(slug), battleId, input)
}

export async function callFullTime(slug: string, battleId: string): Promise<BattleResult> {
  return callFullTimeFor(await battleContext(slug), battleId)
}

export async function reportFinish(slug: string, battleId: string): Promise<BattleResult> {
  return reportFinishFor(await battleContext(slug), battleId)
}

export async function reportDefeat(slug: string, battleId: string, by?: string): Promise<BattleResult> {
  return reportDefeatFor(await battleContext(slug), battleId, by)
}

export async function wantRematch(slug: string, battleId: string): Promise<BattleResult> {
  return wantRematchFor(await battleContext(slug), battleId)
}

export async function startRematch(slug: string, battleId: string): Promise<BattleResult> {
  return startRematchFor(await battleContext(slug), battleId)
}

export async function restartBattle(slug: string, battleId: string): Promise<BattleResult> {
  return restartBattleFor(await battleContext(slug), battleId)
}

export async function cancelBattle(slug: string, battleId: string): Promise<BattleResult> {
  return cancelBattleFor(await battleContext(slug), battleId)
}

/** A level `/battle` can offer: enough to list, and the ref `createBattle` takes. */
export interface SummonableXp {
  ref: string
  name: string
  blurb: string | null
}

export type SummonablesResult =
  | { ok: true; xps: SummonableXp[] }
  | { ok: false; error: string }

/**
 * The levels a summons from the chat can put a match on.
 *
 * The same three-source shelf the battle page hands its wizard, filtered by the
 * same `fightable` question, so `/battle` and the wizard cannot disagree about
 * what is playable - a level the chat offered and `createBattle` then refused
 * would be a menu that lies. Stripped to three fields because the chat's menu
 * is a list of names, not a shelf of cartridges: no covers, no finishes, and
 * nothing a broadcast payload would bloat on.
 *
 * An action rather than data threaded through the layout, because the menu is
 * opened rarely and from a component that is mounted always - loading every
 * space's shelf into every session for a command most never type would be
 * paying the wizard's bill at the door of every page.
 */
export async function listSummonableXps(slug: string, locale?: string): Promise<SummonablesResult> {
  const context = await requireTenant(slug, { guests: true })
  requireFeature(context, 'battle')
  if (!battleOpen(context)) {
    return { ok: false, error: 'Matches are switched off for this space' }
  }

  const { supabase, tenant } = context
  const shelf = await readShelf(supabase, tenant.id, xpOpen(context), undefined, locale)

  return {
    ok: true,
    xps: [...shelf.inMagazine, ...shelf.catalogue]
      .filter((row) => row.xp !== null && fightable(row.xp))
      .map((row) => ({
        ref: row.xp!.ref,
        name: row.xp!.name,
        blurb: row.xp!.blurb,
      })),
  }
}
