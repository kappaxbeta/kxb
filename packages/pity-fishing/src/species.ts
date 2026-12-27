/**
 * What is down there, and what it is like to have it on the line.
 *
 * One table, because the balance of the whole game is in how these rows
 * compare. Deeper is worth more per minute and costs more of the day on one
 * bite, so the bottom is a bet and the shallows are a wage.
 */
export type Kind = 'tetra' | 'angel' | 'koi' | 'puffer' | 'ray' | 'lantern' | 'sword' | 'tape' | 'bust'

export interface Species {
  name: string
  points: number
  /** How hard it pulls, 0 to about 1.3: how full the line gets, and how fast it fills when the fish runs. */
  strength: number
  /** How much it slows the reel, 0 to 1. */
  weight: number
  /** Swimming, in units a second. */
  speed: number
  /** Half its length. */
  size: number
  /** Where it lives, as parts of the depth. */
  band: readonly [number, number]
  /** Seconds between runs, and seconds in one. No run at all for things that are not alive. */
  calm: number
  run: number
  /** How many a wide sea holds at once. */
  crowd: number
  /** The first night it turns up. */
  from: number
  /** The line under its name when you land one. */
  says: string
}

export const SPECIES: Record<Kind, Species> = {
  tetra: {
    name: 'NEON TETRA', points: 40, strength: 0.12, weight: 0.05, speed: 30, size: 7, band: [0.05, 0.26],
    calm: 1.6, run: 0.5, crowd: 6, from: 1, says: 'a real fish. look it up.',
  },
  angel: {
    name: 'ANGELFISH', points: 90, strength: 0.36, weight: 0.2, speed: 20, size: 10, band: [0.16, 0.44],
    calm: 1.7, run: 0.7, crowd: 5, from: 1, says: 'it forgives you already.',
  },
  koi: {
    name: 'MALL KOI', points: 170, strength: 0.52, weight: 0.35, speed: 25, size: 14, band: [0.3, 0.6],
    calm: 1.6, run: 0.8, crowd: 4, from: 1, says: 'escaped from a fountain in 1994.',
  },
  puffer: {
    name: 'PUFFER', points: 260, strength: 0.62, weight: 0.5, speed: 13, size: 11, band: [0.45, 0.74],
    calm: 1.9, run: 1.2, crowd: 3, from: 1, says: 'takes everything personally.',
  },
  ray: {
    name: 'LASER RAY', points: 400, strength: 0.82, weight: 0.6, speed: 20, size: 20, band: [0.62, 0.88],
    calm: 1.7, run: 0.9, crowd: 3, from: 1, says: 'you caught some rays.',
  },
  lantern: {
    name: 'LANTERN FISH', points: 640, strength: 0.98, weight: 0.68, speed: 11, size: 16, band: [0.84, 0.97],
    calm: 1.5, run: 1, crowd: 2, from: 1, says: 'left a light on for you.',
  },
  sword: {
    name: 'SYNTH MARLIN', points: 950, strength: 1.2, weight: 0.5, speed: 56, size: 25, band: [0.34, 0.8],
    calm: 1.1, run: 1.1, crowd: 1, from: 3, says: 'eighty minutes of saxophone.',
  },
  tape: {
    name: 'VHS TAPE', points: 10, strength: 0.05, weight: 0.3, speed: 5, size: 8, band: [0.12, 0.8],
    calm: Infinity, run: 0, crowd: 2, from: 1, says: 'be kind. rewind.',
  },
  bust: {
    name: 'MARBLE BUST', points: 320, strength: 0.6, weight: 0.86, speed: 0, size: 14, band: [0.975, 0.975],
    calm: Infinity, run: 0, crowd: 1, from: 2, says: 'very quiet. good listener.',
  },
}

export const KINDS = Object.keys(SPECIES) as Kind[]

/** Things that never bite: you have to bring the hook to them, and they do not mind. */
export const isJunk = (kind: Kind) => kind === 'tape' || kind === 'bust'
