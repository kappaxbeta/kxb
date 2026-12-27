import 'server-only'
import type { BattleMatch } from '@kxb/api'
import type { BattleView } from '@/domain/battle/queries'

/**
 * A match, as the phone is told about it.
 *
 * The web's `BattleView` minus what the app has no use for - xp rules, each
 * player's home tenant - so a column added to the read model for the web does
 * not reach a phone without somebody deciding it should. See
 * `packages/api/src/contract/battles.ts`.
 */
export function toBattleMatch(
  view: BattleView,
  worldNames?: ReadonlyMap<string, string>,
  levelNames?: ReadonlyMap<string, string>,
): BattleMatch {
  return {
    id: view.id,
    name: view.name,
    mode: view.mode,
    worldId: view.worldId,
    worldName: worldNames?.get(view.worldId) ?? null,
    // The match's own name where the level's is not known: a level since removed
    // still has a match somebody is looking at.
    xp: view.xpId ? { ref: view.xpId, name: levelNames?.get(view.xpId) ?? view.name } : null,
    status: view.status,
    abandoned: view.abandoned,
    winner: view.winner,
    createdBy: view.createdBy,
    createdAt: view.createdAt,
    rematchBattleId: view.rematchBattleId,
    players: view.participants.map((p) => ({
      userId: p.userId,
      name: p.name,
      side: p.side,
      ready: p.ready,
      defeated: p.defeated,
      wantsRematch: p.wantsRematch,
      place: p.place,
      seconds: p.seconds,
    })),
    football: view.football,
    race: view.race,
    score: view.score,
    startedAt: view.startedAt,
  }
}

/**
 * Does this app know what to do with a match fought in a level?
 *
 * It says so with `xp=1`. Version 1.0.0 does not: it would draw the ground and
 * none of the game, so for it a level's match is left out of the lobby and
 * refused by id rather than opened and wrong.
 */
export function opensLevels(request: Request): boolean {
  return new URL(request.url).searchParams.get('xp') === '1'
}

/** Is this a match the asking app can play? See `opensLevels`. */
export function playableInApp(view: Pick<BattleView, 'xpId'>, levels: boolean): boolean {
  return levels || view.xpId === null
}
