/**
 * What a card is: a cost, and a list of things that happen in order.
 *
 * Nothing here is a function. A card is data all the way down, so what it says
 * on its face (./describe) and what it does (../rules/perform) are read off
 * the same list and cannot disagree.
 */

/** How good a card is, which is also who gives it to you. */
export type Kind =
  /** What every run starts with. */
  | 'starter'
  /** What winning gives you. */
  | 'plain'
  /** What losing gives you, in three sizes. */
  | 'sorry'
  | 'so-sorry'
  | 'heartbroken'
  /** Thrown by the crowd in the middle of a fight, and gone after it. */
  | 'crowd'
  /** Slipped into your deck by a rival. */
  | 'junk'

export const PITY_KINDS = ['sorry', 'so-sorry', 'heartbroken'] as const
export type PityKind = (typeof PITY_KINDS)[number]

/** Something that is counted while a fight is on. */
export type Tally =
  /** Fights lost in this run. */
  | 'losses'
  /** Health you are missing. */
  | 'missing'
  /** Damage taken in this fight. */
  | 'taken'
  /** Guilt on the rival. */
  | 'guilt'
  /** Your guard. */
  | 'guard'

/** A number, or one that grows with something: `base + per * of`, rounded down. */
export type Amount = number | { base: number; per: number; of: Tally }

export type Effect =
  /** Damage to the rival, `times` over. Your hype is added to every hit. */
  | { do: 'hit'; n: Amount; times?: number }
  /** Stops damage until your next turn. */
  | { do: 'guard'; n: Amount }
  /** Takes that much off every hit the rival makes. Wears off by one a turn. */
  | { do: 'guilt'; n: number }
  /** Damage at the start of the rival's turn, past its guard. Fades by one. */
  | { do: 'static'; n: number }
  /** Added to every hit you make for the rest of the fight. */
  | { do: 'hype'; n: number }
  | { do: 'heal'; n: number }
  | { do: 'draw'; n: number }
  | { do: 'nerve'; n: number }
  /** Costs you health, past your guard. Never the last point. */
  | { do: 'hurt'; n: number }

export interface Face {
  id: string
  name: string
  cost: number
  kind: Kind
  effects: readonly Effect[]
  /** Gone for the rest of the fight once played. */
  once?: true
  /** Stays in your hand when the turn ends. */
  keeps?: true
  quip: string
}

/** One card in somebody's deck. Two of the same face are two cards. */
export interface Card {
  uid: number
  id: string
}
