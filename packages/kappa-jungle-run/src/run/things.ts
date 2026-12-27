import { CHARGES, chargesIn, FULL, SPILL } from './aura'
import { DUCKED, TALL } from '../course'
import type { Run } from './state'

/** An arm's length. A ball he only just missed is a ball he had. */
const REACH = 1.25

/** The things lying about: balls to have, and blocks to run into. */
export function touchThings(run: Run): void {
  const middle = run.y + (run.ducking > 0 ? 0.6 : 0.95)
  for (const orb of run.course.orbs) {
    if (orb.taken || Math.abs(orb.s - run.s) > REACH) continue
    if (Math.hypot(orb.x - run.x, orb.y - middle) > REACH) continue
    orb.taken = true
    run.found += orb.worth
    run.row = run.t < run.rowEnds ? run.row + 1 : 1
    run.rowEnds = run.t + 1.1
    const before = chargesIn(run.aura)
    run.aura = Math.min(FULL, run.aura + orb.worth)
    run.cues.push({ type: 'orb', orb, row: run.row })
    if (chargesIn(run.aura) > before && before < CHARGES) run.cues.push({ type: 'charge', charges: chargesIn(run.aura) })
  }
  if (run.lift) return
  const tall = run.ducking > 0 ? DUCKED : TALL
  for (const block of run.course.blocks) {
    if (block.hit || run.s < block.s0 - 0.25 || run.s > block.s1 + 0.1) continue
    if (Math.abs(run.x - block.x) > block.half + 0.25 || run.y > block.y1 - 0.12 || run.y + tall < block.y0) continue
    block.hit = true
    const spilled = Math.min(run.aura, SPILL)
    run.aura -= spilled
    run.dazed = 0.75
    run.row = 0
    run.cues.push({ type: 'bump', spilled })
  }
}
