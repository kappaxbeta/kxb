/** Matches: the lobby, one match, and the verbs a player sends while it runs. */

import type {
  BattleDefeat,
  BattleGoal,
  BattleJoin,
  BattleResponse,
  BattlesResponse,
  BattleVerb,
  BattleVerbResponse,
  NewBattle,
} from '../contract'
import type { Request } from './core'

export interface BattlesApi {
  battles(slug: string): Promise<BattlesResponse>
  battle(slug: string, battleId: string): Promise<BattleResponse>
  startNewBattle(slug: string, battle: NewBattle): Promise<BattleVerbResponse>
  joinBattle(slug: string, battleId: string, join?: BattleJoin): Promise<BattleVerbResponse>
  setBattleReady(slug: string, battleId: string, ready: boolean): Promise<BattleVerbResponse>
  reportBattleGoal(slug: string, battleId: string, goal: BattleGoal): Promise<BattleVerbResponse>
  reportBattleDefeat(slug: string, battleId: string, defeat?: BattleDefeat): Promise<BattleVerbResponse>
  /** The verbs that carry no body: leave, start, full-time, finish, rematch, again, cancel. */
  battleVerb(
    slug: string,
    battleId: string,
    verb: Exclude<BattleVerb, 'join' | 'ready' | 'goal' | 'defeat'>,
  ): Promise<BattleVerbResponse>
}

export function battlesApi(request: Request): BattlesApi {
  const base = (slug: string) => `/spaces/${encodeURIComponent(slug)}/battles`
  const verb = (slug: string, battleId: string, name: BattleVerb, body: unknown = {}) =>
    request<BattleVerbResponse>(`${base(slug)}/${encodeURIComponent(battleId)}/${name}`, {
      method: 'POST',
      body,
    })

  return {
    // `xp: 1` says this app can open a match fought in a level - see `contract/battles.ts`.
    battles: (slug) => request<BattlesResponse>(base(slug), { query: { xp: 1 } }),
    battle: (slug, battleId) =>
      request<BattleResponse>(`${base(slug)}/${encodeURIComponent(battleId)}`, { query: { xp: 1 } }),
    startNewBattle: (slug, battle) =>
      request<BattleVerbResponse>(base(slug), { method: 'POST', body: battle }),
    joinBattle: (slug, battleId, join = {}) => verb(slug, battleId, 'join', join),
    setBattleReady: (slug, battleId, ready) => verb(slug, battleId, 'ready', { ready }),
    reportBattleGoal: (slug, battleId, goal) => verb(slug, battleId, 'goal', goal),
    reportBattleDefeat: (slug, battleId, defeat = {}) => verb(slug, battleId, 'defeat', defeat),
    battleVerb: (slug, battleId, name) => verb(slug, battleId, name),
  }
}
