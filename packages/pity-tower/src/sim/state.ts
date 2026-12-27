import type { GuestKind } from './guests'
import type { TowerKind } from './towers'

/** A whole night, as plain JSON. */
export const HZ = 10
export const DT = 1 / HZ
/** Midnight to six. */
export const HOURS = 6
export const HOUR = 40
/** The gates stay shut this long, so that there is something to walk into. */
export const CALM = 12
export const NIGHT = CALM + HOURS * HOUR
export const LIGHTS = 20

export const REWIND_EVERY = 45
export const REWIND_BY = 5
export const GLITCH_EVERY = 32
export const GLITCH_LONG = 5
export const GLITCH_REACH = 1.9
/** This many guests lost without one getting through, and somebody feels sorry for the sender. */
export const SORRY_AFTER = 14
export const SYMPATHY = 30
/** For each light that goes out. */
export const CONDOLENCES = 14

/** 0 builds, 1 sends. */
export type Side = 0 | 1
export type Level = 'mild' | 'fair' | 'grim'
export const LEVELS: readonly Level[] = ['mild', 'fair', 'grim']

export type Chair = {
  /** Whoever is sitting here, or null for the computer. */
  person: string | null
  name: string
  /** How well the computer plays while it sits here. */
  level: Level
  /** The step it next has a thought on. */
  thinks: number
  /** What it is saving up for: a number of its own to remember between thoughts. */
  mood: number
}

export type Tower = {
  id: number
  kind: TowerKind
  x: number
  y: number
  level: number
  /** Seconds until it may hit again. */
  wait: number
  /** Seconds it is still switched off for. */
  dark: number
  fallen: number
}
export type Guest = {
  id: number
  kind: GuestKind
  gate: 0 | 1
  /** Cells along the road. Below zero it is still queueing outside. */
  along: number
  hp: number
  full: number
}

export type Tally = { built: number; spent: number; sent: number; fallen: number; through: number; pitied: number }

export type Game = {
  seed: number
  tick: number
  rng: number
  chairs: [Chair, Chair]
  coins: number
  hype: number
  /** What sending has added to the sender's income, a second. */
  buzz: number
  lights: number
  towers: Tower[]
  guests: Guest[]
  /** Seconds until each side's trick is back. */
  tricks: [number, number]
  /** Guests fallen since the last one got through. */
  sorry: number
  nextId: number
  tally: Tally
  winner: Side | null
}

/** Things worth a noise or a flash. Never part of the game: two machines may each make their own. */
export type Cue =
  | { type: 'built'; x: number; y: number; kind: TowerKind; level: number }
  | { type: 'sold'; x: number; y: number; coins: number }
  | { type: 'sent'; gate: 0 | 1; kind: GuestKind }
  | { type: 'hit'; tower: number; kind: TowerKind; guests: number[] }
  | { type: 'fallen'; x: number; y: number; kind: GuestKind; worth: number }
  | { type: 'through'; kind: GuestKind; bite: number }
  | { type: 'pity'; side: Side; amount: number }
  | { type: 'rewind' }
  | { type: 'glitch'; x: number; y: number; towers: number }
  | { type: 'hour'; hour: number }
  | { type: 'over'; winner: Side }

export const secondsOf = (game: Game): number => game.tick * DT
/** -1 while the gates are shut, then 0 to 5. */
export const hourOf = (game: Game): number => Math.min(HOURS - 1, Math.floor((secondsOf(game) - CALM) / HOUR))
/** 0 at midnight, 1 at sunrise. */
export const dawnOf = (game: Game): number => Math.max(0, Math.min(1, (secondsOf(game) - CALM) / (HOURS * HOUR)))
/** Guests grow through the night as the builder's towers do. */
export const toughness = (game: Game): number => {
  const dawn = dawnOf(game)
  return 1 + 2.5 * dawn + 5.6 * dawn * dawn
}
