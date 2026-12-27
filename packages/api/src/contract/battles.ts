/**
 * Matches, played from the app: the lobby, one match, and the verbs a player
 * sends while it runs.
 *
 * ---------------------------------------------------------------------------
 * Two kinds of match, and who is told about the second
 * ---------------------------------------------------------------------------
 * An **xo** match is a mode and a clock on a piece of ground - football, a
 * free-for-all, teams, one against all, a race - and an **xp** match is a level
 * that already is its own mode and clock. The app plays the first kind with its
 * own screens; the second opens as the web's match page inside the app (`match`
 * in `web-studio.ts`), because the runtime for levels is the web's.
 *
 * Version 1.0.0 of the app knew only the first kind and would open an xp match
 * as an empty field. So xp matches are sent only to a client that asks for them
 * with `xp=1`, which this client always does: without it the lobby leaves them
 * out and reading one by id is refused, exactly as before.
 *
 * ---------------------------------------------------------------------------
 * Wire shapes, not the domain's
 * ---------------------------------------------------------------------------
 * `BattleMatch` is the web's `BattleView` cut to what a phone draws: no xp
 * rules, no tenant id on each player. The modes, sides and bounds are copies of
 * `src/domain/battle/events.ts` - this package cannot import it - and the
 * decider checks every bound again, so a copy that drifted would be refused,
 * never written.
 */

import { z } from 'zod'

export const BATTLE_MODES = ['football', 'ffa', 'team', 'one_vs_all', 'race'] as const
export type BattleMode = (typeof BATTLE_MODES)[number]

export const BATTLE_TEAMS = ['red', 'blue'] as const
export type BattleTeam = (typeof BATTLE_TEAMS)[number]

/** Teams for team play and football, champion/challengers for one against all. */
export const BATTLE_SIDES = ['red', 'blue', 'champion', 'challengers'] as const
export type BattleSide = (typeof BATTLE_SIDES)[number]

export const MIN_MATCH_MINUTES = 3
export const MAX_MATCH_MINUTES = 10
export const MAX_SCORE_LIMIT = 20
export const BATTLE_NAME_MAX = 60
export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 16

export type BattleStatus = 'open' | 'live' | 'ended' | 'cancelled'

export interface BattlePlayer {
  userId: string
  name: string
  side: BattleSide | null
  ready: boolean
  defeated: boolean
  wantsRematch: boolean
  /** A race's finishing place, 1-based; null until home. */
  place: number | null
  /** How long their race took, in seconds; null until home. */
  seconds: number | null
}

export interface BattleMatch {
  id: string
  name: string
  mode: BattleMode
  /** The world it is played in. Equal to the space's id for its own lounge. */
  worldId: string
  /** What that ground is called, where the server knows - the hub's "football · Football pitch". */
  worldName?: string | null
  /**
   * The level it is fought inside, or null for an xo match. Absent from a server
   * that predates it, which never sends an xp match.
   */
  xp?: { ref: string; name: string } | null
  status: BattleStatus
  /** Ended by the day-later sweep rather than a whistle. */
  abandoned: boolean
  winner: { type: 'player' | 'side'; id: string } | null
  createdBy: string | null
  createdAt: string
  rematchBattleId: string | null
  players: BattlePlayer[]
  football: { durationMinutes: number; scoreLimit?: number; damage: boolean; respawn: boolean } | null
  race: { durationMinutes: number; damage: boolean } | null
  score: { red: number; blue: number }
  /**
   * When the whistle went. The clock is *derived* from this - remaining is
   * `durationMinutes * 60 - (now - startedAt)` - and never sent, exactly as the
   * web derives it in `matchRemaining`.
   */
  startedAt: string | null
}

/** Somewhere a match can be played: the space's lounge or one of its battlefields. */
export interface BattleArena {
  worldId: string
  name: string
  lounge: boolean
}

/**
 * A catalogue ground - the football pitch, the race course, the cage - which a
 * space stands up the first time a match is summoned onto it (the web's
 * `ensureTemplateWorld`), or lays into a new world of its own.
 *
 * The ids are the web's `WORLD_TEMPLATE_IDS`; the server sends the list, so
 * a ground added there reaches an installed app without a release.
 */
export interface BattleGround {
  id: string
  name: string
  blurb: string
  /** Has a goal at each end - the wizard's "has goals". */
  football: boolean
  /** Has a start and a finish - the wizard's "start & finish". */
  race: boolean
}

export interface BattlesResponse {
  running: BattleMatch[]
  recent: BattleMatch[]
  /**
   * The space's own grounds: its lounge and the worlds it built. A template
   * ground already stood up is left out here - it is offered as `grounds`.
   */
  arenas: BattleArena[]
  /** The catalogue grounds, in the web's order. Absent from a server that predates it. */
  grounds?: BattleGround[]
  /** A few match names in the web's style, for the wizard's "Another one". */
  names?: string[]
  /** Whether this person may make a new world here (owner or admin). */
  canMakeWorlds?: boolean
  /**
   * Whether a new match can be started now, and the sentence when not - the
   * plan's match ceiling, or a space whose writes are closed to this person.
   */
  canStart: boolean
  cannotStart: string | null
}

export interface BattleResponse {
  battle: BattleMatch
  /** The caller, so the room knows which row is "you". */
  me: string
}

export const newBattleSchema = z.object({
  name: z.string().trim().min(1).max(BATTLE_NAME_MAX),
  mode: z.enum(BATTLE_MODES),
  /** Omitted means the space's own lounge - unless `groundId` names a catalogue ground. */
  worldId: z.uuid().optional(),
  /**
   * A catalogue ground (`BattleGround.id`), stood up on first use. Instead of
   * `worldId`, never with it.
   */
  groundId: z.string().regex(/^[a-z0-9-]{1,40}$/).optional(),
  /**
   * A level to fight inside (`ArcadeLevel.ref`). Instead of a world or a ground,
   * never with one. The level decides the mode, the clock and the target, so
   * `mode` is ignored and `football` and `race` are refused beside it.
   */
  xpId: z.string().regex(/^[a-z0-9][a-z0-9-]*$/).max(64).optional(),
  football: z
    .object({
      durationMinutes: z.number().int().min(MIN_MATCH_MINUTES).max(MAX_MATCH_MINUTES),
      scoreLimit: z.number().int().min(1).max(MAX_SCORE_LIMIT).optional(),
      damage: z.boolean().default(true),
      respawn: z.boolean().default(true),
    })
    .optional(),
  race: z
    .object({
      durationMinutes: z.number().int().min(MIN_MATCH_MINUTES).max(MAX_MATCH_MINUTES),
      damage: z.boolean().default(true),
    })
    .optional(),
})

export type NewBattle = z.input<typeof newBattleSchema>

/** Join, with or without a side; sending it again with a side changes sides. */
export const battleJoinSchema = z.object({ side: z.enum(BATTLE_SIDES).optional() })
export type BattleJoin = z.infer<typeof battleJoinSchema>

export const battleReadySchema = z.object({ ready: z.boolean() })
export type BattleReady = z.infer<typeof battleReadySchema>

/**
 * A goal, reported by whichever client steps the ball.
 *
 * `id` is minted by the reporter and is the key the server dedupes on, so a
 * retried report after a dropped answer scores once.
 */
export const battleGoalSchema = z.object({
  id: z.uuid(),
  side: z.enum(BATTLE_TEAMS),
  by: z.uuid().optional(),
  ownGoal: z.boolean().optional(),
})
export type BattleGoal = z.infer<typeof battleGoalSchema>

/** Report your own knockout; `by` is who did it. Ignored by football, by design. */
export const battleDefeatSchema = z.object({ by: z.uuid().optional() })
export type BattleDefeat = z.infer<typeof battleDefeatSchema>

/**
 * The verbs, each a POST to `/spaces/:slug/battles/:id/<verb>`.
 *
 * `rematch` says "I'll go again"; `again` is the host starting the rematch
 * and answers with the new match's id.
 */
export const BATTLE_VERBS = [
  'join',
  'leave',
  'ready',
  'start',
  'goal',
  'full-time',
  'finish',
  'defeat',
  'rematch',
  'again',
  'cancel',
] as const
export type BattleVerb = (typeof BATTLE_VERBS)[number]

export interface BattleVerbResponse {
  /** The match the verb landed on - for `again`, the new one. */
  battleId: string
}
