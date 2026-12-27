import type { Item } from './items'

/** One car: where it is on the road, what it is doing, and what it is carrying. */

/** What the driver wants. Filled in by hands, by a bot, or left alone for a car somebody else drives. */
export type Wheel = {
  /** -1 left to 1 right. */
  steer: number
  gas: boolean
  brake: boolean
  drift: boolean
  use: boolean
}

export type Car = {
  id: string
  name: string
  /** Its place in the paint list, and on the grid. */
  slot: number
  bot: boolean
  /** Simulated on this machine. Otherwise it is following somebody else's word for it. */
  here: boolean
  /** Driven by a bot's brain: a bot, or a person who has crossed the line or closed the tab. */
  auto: boolean
  wheel: Wheel

  /** Metres driven, all laps added up. Negative on the grid. */
  s: number
  /** Metres right of the middle. */
  x: number
  /** Which way the nose points, against the road. Positive is right. */
  nose: number
  speed: number

  /** -1 or 1 while sliding, and for how long it has been. */
  sliding: number
  charge: number
  /** Seconds left of each of these. */
  boost: number
  spin: number
  safe: number
  star: number
  dazed: number
  shield: boolean
  tow: number

  item: Item | null
  /** Nitros left in a triple. */
  uses: number
  /** Seconds until the box says what it was. */
  rolling: number
  useHeld: boolean

  /** When it crossed the line, in race time, or null. */
  finished: number | null
  lapAt: number
  bestLap: number | null
  /** How long the gas has been down before the lights go. */
  revving: number
  /** Only for the picture: how hard it leans. */
  lean: number
  /** Whether we have heard where it is, for a race walked into halfway. */
  known: boolean
}

export const newWheel = (): Wheel => ({ steer: 0, gas: false, brake: false, drift: false, use: false })

export const newCar = (id: string, name: string, slot: number, bot: boolean): Car => ({
  id,
  name,
  slot,
  bot,
  here: true,
  auto: bot,
  wheel: newWheel(),
  ...gridPlace(slot),
  nose: 0,
  speed: 0,
  sliding: 0,
  charge: 0,
  boost: 0,
  spin: 0,
  safe: 0,
  star: 0,
  dazed: 0,
  shield: false,
  tow: 0,
  item: null,
  uses: 0,
  rolling: 0,
  useHeld: false,
  finished: null,
  lapAt: 0,
  bestLap: null,
  revving: 0,
  lean: 0,
  known: true,
})

/** Two by two, staggered, the first car nearest the line. */
export const gridPlace = (slot: number): { s: number; x: number } => ({
  s: -6 - slot * 4.6,
  x: slot % 2 === 0 ? -3.4 : 3.4,
})
