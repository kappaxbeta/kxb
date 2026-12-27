import { clamp, GRAVITY, middleAt, standsAt, topAt, type Slab } from '../course'
import type { Hands } from './hands'
import type { Run } from './state'

/**
 * Somebody to run it when nobody is there.
 *
 * The tests use a careful one to prove that every course can be crossed, and
 * ./scripts/tune.ts uses clumsy ones to see how far people get. `slip` is how
 * clumsy: seconds of being early or late, drawn fresh for every obstacle.
 * `blind` is how often he does not see one coming at all, and `stray` how many
 * metres beside the middle of things he aims.
 */
export interface Habits {
  slip: number
  blind: number
  stray: number
}
/** A slip this long is not seeing it. */
const BLIND = 9

export const CAREFUL: Habits = { slip: 0, blind: 0, stray: 0 }

export function runner(habits: Habits, random: () => number): (run: Run, hands: Hands) => void {
  const slips = new Map<number, number>()
  const strays = new Map<number, number>()
  const strayFor = (id: number) => {
    const stray = strays.get(id) ?? (random() + random() - 1) * 2 * habits.stray
    strays.set(id, stray)
    return stray
  }
  const slipFor = (id: number) => {
    let slip = slips.get(id)
    if (slip === undefined) {
      slip = random() < habits.blind ? BLIND : (random() + random() - 1) * 1.6 * habits.slip
      slips.set(id, slip)
    }
    return slip
  }

  /** The wall he last jumped off: not that one again. */
  let left = 0

  return (run, hands) => {
    const { course, s, speed } = run
    const main = course.slabs.filter((one) => !one.extra && standsAt(one, run.t))
    const wall = course.walls.find((one) => one.id !== left && one.s1 > s && one.s0 < s + speed * 0.75)
    const blocks = course.blocks.filter((one) => !one.hit && one.s1 > s && one.s0 < s + speed * 1.1)

    if (run.wall) {
      // Off again just before it ends, or when it is about to let go of him.
      const slip = Math.min(0.4, Math.abs(slipFor(run.wall.id)))
      hands.hold = true
      hands.aim = run.wall.x
      if (run.wall.s1 - s < speed * (0.06 - slip * 0.3) || run.vy < -2.6) {
        hands.jump = true
        left = run.wall.id
      }
      return
    }

    if (run.ground) {
      const { ground } = run
      const next = main.find((one) => one.s0 > ground.s1 - 0.01)
      hands.hold = true
      hands.aim = onFoot(run, ground, next, blocks) + strayFor(ground.id)
      for (const block of blocks) {
        const until = (block.s0 - s) / speed + slipFor(block.id)
        if (Math.abs(run.x - block.x) > block.half + 0.3 || until < 0) continue
        if (block.kind === 'branch') hands.duck ||= until < 0.2 && run.ducking <= 0.1
        else hands.jump ||= until < 0.24
      }
      const until = (ground.s1 - s) / speed
      const joined = next && next.s0 - ground.s1 < 0.6 && Math.abs(next.x - run.x) < next.half
      if (!joined && slipFor(ground.id) < BLIND && until < 0.045 + slipFor(ground.id) && run.ducking <= 0) hands.jump = true
      return
    }

    // In the air: the first thing he will not have flown past by the time he is down there.
    const target = main.find((one) => s + speed * comingDown(run, topAt(one, one.s0)) < one.s1 - 0.2)
    hands.aim = wall ? wall.x : target ? middleAt(target, run.t + 0.1) + strayFor(target.id) : run.x
    if (!target) return
    const wide = Math.abs(run.x - middleAt(target, run.t)) > target.half
    const short = s + speed * comingDown(run, topAt(target, target.s0)) < target.s0 + 0.5 || (wide && run.y - topAt(target, s) < 1.5)
    hands.hold = run.vy > 0 || short
    if (short && !wall && run.flaps > 0 && run.vy < -3 && random() < (habits.blind ? 0.06 : 1)) hands.jump = true
  }
}

/** Seconds until his feet are at this height, if nothing else happens. */
function comingDown(run: Run, y: number): number {
  const down = run.y - y
  const inside = run.vy * run.vy + 2 * GRAVITY * down
  return inside <= 0 ? 0 : Math.max(0, (run.vy + Math.sqrt(inside)) / GRAVITY)
}

/** Where to be while running: round the rocks, then lined up for whatever is next, and never over the side. */
function onFoot(run: Run, on: Slab, next: Slab | undefined, blocks: Run['course']['blocks'][number][]): number {
  const middle = middleAt(on, run.t + 0.05)
  const rock = blocks.find((one) => one.kind === 'rock' && one.s0 < on.s1)
  if (rock) return middle + (rock.x > middle ? -1 : 1) * (on.half - 0.55)
  if (!next || on.s1 - run.s > run.speed * 0.55) return middle
  return clamp(middleAt(next, run.t + 0.3), middle - on.half * 0.85, middle + on.half * 0.85)
}
