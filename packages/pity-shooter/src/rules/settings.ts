import type { SkillName } from '../bots/skill'

/** What a match is played to. Whoever owns the room chooses; everybody else is told. */
export type Settings = {
  /** Seats on the island; bots take the ones no person is in. */
  seats: number
  skill: SkillName
  /** Seconds. */
  time: number
  /** First to this many. */
  target: number
}

export const SEATS = [2, 4, 6, 8] as const
export const TARGETS = [10, 15, 25] as const

export const DEFAULTS: Settings = { seats: 6, skill: 'fair', time: 300, target: 15 }
