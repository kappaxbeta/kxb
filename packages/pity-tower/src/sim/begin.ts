import { LIGHTS, REWIND_EVERY, GLITCH_EVERY, type Chair, type Game, type Level, type Side } from './state'

export type Sitting = { person: string; name: string } | null
export type Setup = { seed: number; level: Level; builder: Sitting; sender: Sitting }

/** What the computer is called on each side. */
export const COMPUTERS: Record<Side, string> = { 0: 'THE JANITOR', 1: 'THE PROMOTER' }

const chairFor = (side: Side, who: Sitting, level: Level): Chair => ({ person: who?.person ?? null, name: who?.name ?? COMPUTERS[side], level, thinks: 8 + side * 5, mood: 0 })

export function begin({ seed, level, builder, sender }: Setup): Game {
  return {
    seed,
    tick: 0,
    rng: Math.imul(seed ^ 0x5bd1e995, 0x9e3779b1) >>> 0,
    chairs: [chairFor(0, builder, level), chairFor(1, sender, level)],
    coins: 130,
    hype: 30,
    buzz: 0,
    lights: LIGHTS,
    towers: [],
    guests: [],
    // Neither trick is there from the first minute: the first one saved is a moment.
    tricks: [REWIND_EVERY * 0.7, GLITCH_EVERY * 1.4],
    sorry: 0,
    nextId: 1,
    tally: { built: 0, spent: 0, sent: 0, fallen: 0, through: 0, pitied: 0 },
    winner: null,
  }
}
