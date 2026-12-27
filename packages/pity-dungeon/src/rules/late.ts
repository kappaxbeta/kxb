import { newBeast } from './beast-turn'
import type { BeastKind } from './beasts'
import { steps } from './grid'
import type { Happening } from './happenings'
import { pick } from './random'
import { floorOf } from './rooms'
import { isFree, type Run } from './state'

/**
 * Closing time. Everything down here says what it will do, so somebody with
 * all night could wait for every single opening. Nobody gets all night: after a
 * while, somebody else comes in by the door at the top.
 */
const PATIENCE = 24
const AGAIN = 8
const CROWD = 9
const WHO: readonly (readonly BeastKind[])[] = [['cube'], ['cube', 'dolphin'], ['dolphin', 'cursor']]

/** Turns until the next one, counting this one. */
export const untilLate = ({ here }: Run) => (here < PATIENCE ? PATIENCE - here : AGAIN - ((here - PATIENCE) % AGAIN))

export function lateGuest(run: Run, out: Happening[]): void {
  if (run.here < PATIENCE || (run.here - PATIENCE) % AGAIN !== 0 || run.beasts.length >= CROWD) return
  const door = [3, 2, 4, 1, 5].map((x) => ({ x, y: 0 })).find((spot) => isFree(run, spot) && steps(spot, run.you) > 1)
  if (!door) return
  const one = newBeast(run, pick(run, WHO[floorOf(run.room)]), door)
  run.beasts.push(one)
  out.push({ type: 'late', ids: [one.id] })
}
