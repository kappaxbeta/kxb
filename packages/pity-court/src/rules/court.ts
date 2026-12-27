import type { Card } from '../cases'
import type { Dice } from './random'

/**
 * The whole court, as plain JSON.
 *
 * Everything a screen shows is worked out from this, and all of it travels, so
 * whoever closes their laptop can be replaced by anybody. There is no clock
 * here but `left`, which somebody else counts down (./step).
 */
export const LEAST = 3
export const MOST = 8
export const LETTERS = 140
/** What an objection leaves somebody with. */
export const GAGGED = 40
/** Nobody can hold more pity than this. */
export const HAND = 3

export const PHASES = ['lobby', 'charge', 'writing', 'reading', 'voting', 'verdict', 'done'] as const
export type Phase = (typeof PHASES)[number]

export type Person = {
  id: string
  name: string
  /** In the room now. Somebody who left keeps their points for when they are back. */
  here: boolean
  /** Playing this case. Somebody who walks in halfway watches until the next one. */
  seated: boolean
  score: number
  /** How often they have stood trial. */
  accused: number
  hand: Card[]
  /** How many cards they were ever given: the one number to lose with pride. */
  pitied: number
}

export type Excuse = { by: string; text: string }
export type Vote = { by: string; for: number }
export type Play = { by: string; card: Card; /** Who it is about, for a card that is about somebody. */ at: string }

export type Trial = {
  /** Counts up through the evening, so a word about the last case is not taken for this one. */
  no: number
  crime: number
  accused: string
  excuses: Excuse[]
  /** Which excuse is being read out. */
  shown: number
  votes: Vote[]
  plays: Play[]
  /** Extra time is running, and only for whoever has a note. */
  late: boolean
  /** Everybody who has seen enough of the verdict. */
  seen: string[]
  /** Whoever the court is sorriest for, and what they were given: a card, or a point when there is no next case. */
  sorry: string
  gift: Card | ''
  /** A place in the list of sentences, or of pardons. */
  words: number
}

export type Court = Dice & {
  /** One evening after another: up by one each time a session begins. */
  serial: number
  phase: Phase
  left: number
  /** How long everybody has been done already. */
  quiet: number
  /** How many times round everybody is accused. */
  laps: number
  people: Person[]
  /** Charges already read out, so an evening does not repeat itself. */
  used: number[]
  trial: Trial | null
  /** The best loved excuse so far, for the last page. */
  best: (Excuse & { votes: number; crime: number; name: string }) | null
}

export const newCourt = (seed: number): Court => ({
  rng: seed, serial: 0, phase: 'lobby', left: 0, quiet: 0, laps: 1, people: [], used: [], trial: null, best: null,
})

export const personOf = (court: Court, id: string): Person | null => court.people.find((one) => one.id === id) ?? null
export const playing = (court: Court): Person[] => court.people.filter((one) => one.here && one.seated)
export const present = (court: Court): Person[] => court.people.filter((one) => one.here)
export const between = (court: Court): boolean => court.phase === 'lobby' || court.phase === 'done'
export const hasPlayed = (trial: Trial, id: string, card: Card): boolean => trial.plays.some((one) => one.by === id && one.card === card)
/** In this order: the most points, then whoever sat down first. */
export const ranking = (court: Court): Person[] => [...court.people].sort((one, other) => other.score - one.score)
