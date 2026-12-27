import type { BeastKind } from './beasts'

/**
 * What a ghost does, which is decided by what knocked you out. It means well.
 * How it does it is ./ghosts.
 */
export const HABITS = ['hugger', 'pointer', 'runner', 'screamer', 'standin', 'trainee', 'sleeper'] as const
export type Habit = (typeof HABITS)[number]

export interface HabitFacts {
  name: string
  does: string
  /** Turns it needs before it can do it again, for one that went down on the first floor. */
  rest: number
}

export const HABIT_FACTS: Record<Habit, HabitFacts> = {
  hugger: { name: 'Hugger', does: 'Hugs somebody, who then misses a turn.', rest: 13 },
  pointer: { name: 'Pointer', does: 'Points at somebody. The next hit on them counts double.', rest: 10 },
  runner: { name: 'Runner', does: 'Runs into somebody and knocks them back a tile.', rest: 12 },
  screamer: { name: 'Screamer', does: 'Screams when it gets crowded. Everybody close by forgets what they were doing.', rest: 18 },
  standin: { name: 'Stand-in', does: 'Steps in front of you, now and then in time.', rest: 24 },
  trainee: { name: 'Trainee', does: 'Tells somebody off, for one damage.', rest: 11 },
  sleeper: { name: 'Sleeper', does: 'Sleeps. Lie down next to it and you get a heart, once every few rooms.', rest: 50 },
}

/** Whoever got you, and what it made of you. Giving up makes a sleeper. */
export const HABIT_BY: Record<BeastKind | 'self', Habit> = {
  cube: 'hugger',
  cursor: 'pointer',
  dolphin: 'runner',
  popup: 'screamer',
  bust: 'standin',
  manager: 'trainee',
  self: 'sleeper',
}
