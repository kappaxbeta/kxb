import { begin } from './session'
import { enter } from './door'
import { newCourt, type Court, type Phase } from './court'
import { step } from './step'

/** A court with people in it, for the tests. */
export function court(ids: readonly string[], seed = 7): Court {
  const made = newCourt(seed)
  for (const id of ids) enter(made, id, id.toUpperCase())
  begin(made)
  return made
}

/** Lets time pass until something else is going on, or until it is clear that nothing will be. */
export function until(at: Court, phase: Phase, each?: () => void): void {
  for (let t = 0; t < 2500 && at.phase !== phase; t += 0.1) {
    each?.()
    step(at, 0.1)
  }
  if (at.phase !== phase) throw new Error(`never got to ${phase}, still at ${at.phase}`)
}
export function wait(at: Court, seconds: number): void {
  for (let t = 0; t < seconds; t += 0.1) step(at, 0.1)
}
