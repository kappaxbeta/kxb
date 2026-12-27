import type { BeastKind } from './beasts'
import { inside, same, type Spot } from './grid'
import type { Habit } from './habits'
import type { Thing } from './things'

/**
 * A run, whole, as plain JSON: it can be saved after every step, copied by a
 * bot that wants to look ahead, and compared in a test.
 */
export type Plan =
  | { do: 'rest' }
  | { do: 'step'; to: Spot }
  /** Every tile in it hurts whoever stands there when it lands, whichever side they are on. */
  | { do: 'strike'; tiles: Spot[]; dash?: Spot }
  /** Still counting. The tiles are where it will land. */
  | { do: 'fuse'; tiles: Spot[]; left: number }
  | { do: 'call'; spots: Spot[] }

export interface Beast extends Spot {
  id: number
  kind: BeastKind
  hp: number
  /** What it is about to do. Shown to you before you choose. */
  plan: Plan
  /** Turns it will miss. */
  stun: number
  /** Pointed at: the next hit counts double. */
  marked: boolean
  /** Its own count, for whoever takes turns between things. */
  beat: number
}

/** One of you, from before. This is all that outlives a run. */
export interface Soul {
  /** Which try it was. */
  no: number
  habit: Habit
  /** The room it ended in, from 0. */
  room: number
}

export interface Ghost extends Soul, Spot {
  /** Turns until it is ready again. */
  rest: number
}

export interface You extends Spot {
  hp: number
  max: number
  /** Bubble wrap, if it is still good in this room. */
  wrap: boolean
  /** Waited with a cola in hand. */
  fizzy: boolean
}

export type Stage =
  | { at: 'play' }
  | { at: 'offer'; things: Thing[] }
  | { at: 'dead'; by: BeastKind | 'self'; soul: Soul }
  | { at: 'out' }

export interface Run {
  v: 1
  dice: number
  /** Which try this is, counting from 1. */
  no: number
  room: number
  turn: number
  /** Turns spent in this room. Stay too long and somebody else walks in. */
  here: number
  /** Tiles that are pillars, not floor. */
  walls: Spot[]
  you: You
  beasts: Beast[]
  ghosts: Ghost[]
  things: Thing[]
  knocked: number
  ids: number
  stage: Stage
}

export const has = (run: Run, thing: Thing) => run.things.includes(thing)
export const wallAt = (run: Run, spot: Spot) => !inside(spot) || run.walls.some((wall) => same(wall, spot))
export const beastAt = (run: Run, spot: Spot) => run.beasts.find((beast) => same(beast, spot))
/** Whether somebody could stand there. Ghosts do not count: they have never been in anybody's way. */
export const isFree = (run: Run, spot: Spot) => !wallAt(run, spot) && !beastAt(run, spot) && !same(run.you, spot)

/** Tiles the beasts are about to hit, in the order they were planned. */
export const threats = (run: Run): Spot[] => run.beasts.flatMap(({ plan, stun }) => (stun === 0 && plan.do === 'strike' ? plan.tiles : []))

/** Everything a step may change, copied by hand: a bot does this a million times. */
export function copyOf(run: Run): Run {
  return {
    ...run,
    you: { ...run.you },
    beasts: run.beasts.map((beast) => ({ ...beast })),
    ghosts: run.ghosts.map((ghost) => ({ ...ghost })),
    things: [...run.things],
  }
}
