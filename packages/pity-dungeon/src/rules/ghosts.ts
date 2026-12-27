import { shove } from './beast-turn'
import { heal, hurtBeast } from './blows'
import { CORNERS, DIRS, inside, plus, reach, same, steps, type Spot } from './grid'
import { HABIT_FACTS, type Habit } from './habits'
import type { Happening } from './happenings'
import { pick, roll } from './random'
import { floorOf } from './rooms'
import { has, threats, type Beast, type Ghost, type Run, type Soul } from './state'

/**
 * The ghosts' go: after you, before them.
 *
 * Nobody can hurt a ghost, stand in its way or tell it what to do. It drifts
 * towards whoever it has in mind, does its one thing when it gets there, and
 * then needs a while. One that got further before it went down needs less.
 */
export const MOST_GHOSTS = 9
/** How often one of them looks at the wall instead. */
const DREAMY = 0.3

/** What somebody leaves behind, added to the others. The oldest one moves on when there is no more room. */
export const join = (souls: readonly Soul[], soul: Soul): Soul[] => [...souls, soul].slice(-MOST_GHOSTS)

export function restOf(run: Run, ghost: Soul): number {
  const tapes = run.things.filter((thing) => thing === 'mixtape').length
  const { rest } = HABIT_FACTS[ghost.habit]
  if (ghost.habit === 'sleeper') return rest - tapes * 4
  return Math.max(3, rest - floorOf(ghost.room) * 2 - tapes * 2)
}

export function ghostTurn(run: Run, out: Happening[]): void {
  for (const ghost of run.ghosts) {
    // A stand-in that has just been used says so with a -1, so its rest starts now and not a turn early.
    if (ghost.rest < 0) ghost.rest = restOf(run, ghost)
    else if (ghost.rest > 0) ghost.rest -= 1
    if (run.beasts.length === 0) continue
    if (ghost.habit !== 'sleeper' && roll(run) < DREAMY) {
      out.push({ type: 'drift', who: -ghost.no })
      continue
    }
    if (ghost.rest === 0 && FAVOURS[ghost.habit](run, ghost, out)) {
      ghost.rest = restOf(run, ghost)
      continue
    }
    const to = ghost.habit === 'sleeper' ? null : ghost.habit === 'standin' || ghost.habit === 'screamer' ? run.you : closest(run, ghost)
    if (to) float(run, ghost, to)
  }
}

type Favour = (run: Run, ghost: Ghost, out: Happening[]) => boolean

const FAVOURS: Record<Habit, Favour> = {
  hugger: (run, ghost, out) => {
    const beast = beside(run, ghost, (one) => one.stun === 0)
    if (!beast) return false
    beast.stun = 2
    return did(ghost, beast, out)
  },
  // From wherever it is, at whoever it likes. It does not take requests.
  pointer: (run, ghost, out) => {
    const some = run.beasts.filter((one) => !one.marked)
    if (some.length === 0) return false
    const beast = pick(run, some)
    beast.marked = true
    return did(ghost, beast, out)
  },
  runner: (run, ghost, out) => {
    const beast = beside(run, ghost, () => true)
    if (!beast) return false
    did(ghost, beast, out)
    const dir = DIRS.find((one) => same(plus(ghost, one), beast)) ?? pick(run, DIRS)
    if (!shove(run, beast, plus(beast, dir), out)) hurtBeast(run, beast, 1, out)
    return true
  },
  screamer: (run, ghost, out) => {
    const close = run.beasts.filter((one) => reach(one, run.you) <= 1 && one.stun === 0)
    if (close.length === 0 || !threats(run).some((spot) => same(spot, run.you))) return false
    for (const beast of close) beast.stun = 1
    return did(ghost, run.you, out, 0)
  },
  // Its favour is done in ./blows, at the moment it is needed.
  standin: () => false,
  trainee: (run, ghost, out) => {
    const beast = beside(run, ghost, () => true)
    if (!beast) return false
    did(ghost, beast, out)
    hurtBeast(run, beast, 1, out)
    return true
  },
  sleeper: (run, ghost, out) => {
    if (steps(ghost, run.you) > 1 || run.you.hp >= run.you.max) return false
    did(ghost, run.you, out, 0)
    heal(run, 1, out, -ghost.no)
    return true
  },
}

function did(ghost: Ghost, on: Spot, out: Happening[], id = (on as Beast).id): true {
  out.push({ type: 'favour', who: -ghost.no, on: id, at: { x: on.x, y: on.y } })
  return true
}

const beside = (run: Run, ghost: Ghost, fits: (beast: Beast) => boolean) => run.beasts.find((one) => steps(one, ghost) <= 1 && fits(one))

function closest(run: Run, ghost: Ghost): Spot | null {
  let best: Beast | null = null
  for (const beast of run.beasts) if (!best || steps(beast, ghost) < steps(best, ghost)) best = beast
  return best
}

/** Through pillars, through people, but not on top of each other: nine of them have to stay nine. */
function float(run: Run, ghost: Ghost, to: Spot): void {
  let best: Spot | null = null
  let bar = Math.max(1, steps(ghost, to))
  for (const dir of [...DIRS, ...CORNERS]) {
    const next = plus(ghost, dir)
    if (!inside(next) || run.ghosts.some((one) => one !== ghost && same(one, next))) continue
    const far = steps(next, to) + (steps(next, to) === 0 ? 2 : 0)
    if (far >= bar) continue
    best = next
    bar = far
  }
  if (best) {
    ghost.x = best.x
    ghost.y = best.y
  }
}

/** They come in with you and stand along the wall, looking busy. */
export function seatGhosts(run: Run, souls: readonly Soul[], fresh: boolean): Ghost[] {
  const seats: Spot[] = [6, 0, 5, 1].flatMap((x) => [6, 5, 4].map((y) => ({ x, y })))
  return souls.map((soul, index) => {
    const before = run.ghosts.find((one) => one.no === soul.no)
    // A sleeper's nap goes on from room to room; the others start again, somewhere in the middle of it.
    const rest = soul.habit === 'sleeper' ? (before?.rest ?? 0) : has(run, 'photo') ? 0 : Math.floor(roll(run) * (restOf(run, soul) + (fresh ? 1 : 0)))
    return { no: soul.no, habit: soul.habit, room: soul.room, ...seats[index], rest: Math.max(0, rest) }
  })
}
