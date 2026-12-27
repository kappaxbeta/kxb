import { BEASTS, type BeastKind } from './beasts'
import type { Spot } from './grid'
import type { Habit } from './habits'
import { begin } from './run'
import type { Beast, Ghost, Plan, Run } from './state'

/** An empty room with exactly who the test wants in it. */
export function roomWith(you: Spot, beasts: Beast[], ghosts: Ghost[] = []): Run {
  const run = begin(1)
  return { ...run, walls: [], you: { ...run.you, ...you }, beasts, ghosts, ids: 50 }
}

export const beast = (kind: BeastKind, x: number, y: number, plan: Plan = { do: 'rest' }, id = 7): Beast => ({ id, kind, x, y, hp: BEASTS[kind].hp, plan, stun: 0, marked: false, beat: 0 })
export const ghost = (habit: Habit, x: number, y: number, rest = 0): Ghost => ({ no: 1, habit, room: 0, x, y, rest })

/** A seed whose next turn the ghost pays attention. */
export function awake(run: Run, fits: (run: Run) => boolean): Run {
  for (let dice = 1; dice < 400; dice++) if (fits({ ...run, dice })) return { ...run, dice }
  throw new Error('that ghost never wakes up')
}
