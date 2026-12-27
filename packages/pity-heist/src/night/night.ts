import { layLoot, LOOT, type Piece } from './loot'
import { drawPlan, type Plan } from './plan'
import { timeFor } from './prove'
import { drawRounds, GUARDS, type Round } from './rounds'

/**
 * One night at the museum, all of it, from one number.
 *
 * A draught that cannot be finished is thrown away and the next one drawn from
 * the same number, so a code always means the same night and every code is one
 * that can be done.
 */
export type Night = { seed: number; plan: Plan; rounds: Round[]; loot: Piece[]; need: number; /** Seconds one careful pair needs. */ proven: number }

/** Seconds until dawn. */
export const DAWN = 360
/** What it takes, out of the ten or so that is there. */
export const NEED = 6
/** A night has to be possible with this much of it left over. */
const SPARE = 0.8

let kept: Night | null = null

export function growNight(seed: number): Night {
  if (kept?.seed === seed) return kept
  for (let draught = 0; ; draught += 1) {
    const dice = { rng: (Math.imul(seed + 1, 0x9e3779b1) + Math.imul(draught, 0x85ebca6b)) >>> 0 }
    const plan = drawPlan(dice)
    const rounds = drawRounds(dice, plan)
    if (rounds.length < GUARDS) continue
    const loot = layLoot(dice, plan)
    const proven = timeFor(plan, rounds, loot, NEED, (piece) => LOOT[piece.kind].worth, DAWN * SPARE)
    if (proven === null) continue
    kept = { seed, plan, rounds, loot, need: NEED, proven }
    return kept
  }
}
