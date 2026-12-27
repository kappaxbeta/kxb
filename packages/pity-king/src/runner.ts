import type { Mercy } from './pity'
import {
  girderBelow,
  HALF,
  ladderAt,
  RUNNER_HALF,
  spans,
  surfaceY,
  type Ladder,
  type Tower,
} from './tower'

/**
 * The climber: run, jump, climb, fall.
 *
 * A platformer of the old arcade kind, on purpose. A jump is committed - the
 * speed you leave the girder with is the speed you keep, no steering in the
 * air - because reading a ring's speed and choosing the moment *is* the
 * game, and air control would turn it into dodging. Ladders are grabbed by
 * pressing up (or down, from the top) within reach of one, and on a ladder
 * there is no jumping. Walking off the low end of a girder is a fall, and a
 * fall further than `mercy.fallLimit` is a death - which the king's pity
 * raises, so the same drop that killed you twice stops killing you.
 *
 * Pure: no clock, no randomness, no drawing. ./session calls `stepRunner`
 * once a tick with the held buttons, and reads what happened from the result.
 */

export const RUN = 3.4
export const JUMP = 6.4
export const GRAVITY = 19
export const CLIMB = 2.5

export type Buttons = {
  left: boolean
  right: boolean
  up: boolean
  down: boolean
  /** Latched on press, consumed by the tick that reads it. */
  jump: boolean
}

export const noButtons = (): Buttons => ({ left: false, right: false, up: false, down: false, jump: false })

export type RunnerState = 'ground' | 'air' | 'climb' | 'dead'

export type Runner = {
  x: number
  /** Feet. */
  y: number
  vx: number
  vy: number
  state: RunnerState
  /** The girder underfoot, or the one last left. */
  girder: number
  ladder: Ladder | null
  /** Where the current fall or jump began, to price the landing. */
  from: number
  facing: number
  /** Distance walked or climbed, for the legs to swing by. */
  stride: number
}

export function newRunner(tower: Tower): Runner {
  return {
    x: tower.start.x,
    y: tower.start.y,
    vx: 0,
    vy: 0,
    state: 'ground',
    girder: 0,
    ladder: null,
    from: tower.start.y,
    facing: -1,
    stride: 0,
  }
}

/** What happened this tick that is worth a noise. 'landed' is from the air, never off a ladder. */
export type Step = 'jumped' | 'landed' | 'fell' | 'grabbed' | null

function clampToWalls(runner: Runner): void {
  const limit = HALF - RUNNER_HALF
  if (runner.x < -limit) {
    runner.x = -limit
    runner.vx = 0
  } else if (runner.x > limit) {
    runner.x = limit
    runner.vx = 0
  }
}

function ground(runner: Runner, tower: Tower, buttons: Buttons, dt: number, mercy: Mercy): Step {
  const up = buttons.up && !buttons.down ? ladderAt(tower, runner.girder, runner.x, 'up') : null
  const down = buttons.down && !buttons.up ? ladderAt(tower, runner.girder, runner.x, 'down') : null
  const ladder = up ?? down
  if (ladder) {
    runner.state = 'climb'
    runner.ladder = ladder
    runner.x = ladder.x
    runner.vx = 0
    if (down) runner.y = ladder.top - 0.02
    return 'grabbed'
  }

  const walk = (buttons.right ? 1 : 0) - (buttons.left ? 1 : 0)
  runner.vx = walk * RUN
  if (walk) runner.facing = walk

  if (buttons.jump) {
    runner.state = 'air'
    runner.vy = JUMP * mercy.jump
    runner.from = runner.y
    return 'jumped'
  }

  runner.x += runner.vx * dt
  runner.stride += Math.abs(runner.vx * dt)
  clampToWalls(runner)
  const girder = tower.girders[runner.girder]
  if (!spans(girder, runner.x)) {
    // Walked off the low end into the gap.
    runner.state = 'air'
    runner.vy = 0
    runner.from = runner.y
    runner.vx *= 0.6
    return null
  }
  runner.y = surfaceY(girder, runner.x)
  return null
}

function air(runner: Runner, tower: Tower, dt: number, mercy: Mercy): Step {
  const before = runner.y
  runner.vy -= GRAVITY * dt
  runner.x += runner.vx * dt
  clampToWalls(runner)
  runner.y += runner.vy * dt
  if (runner.vy > 0) return null

  // Land on whatever girder line was crossed this tick.
  const landing = girderBelow(tower, runner.x, before + 0.05)
  if (landing) {
    const line = surfaceY(landing, runner.x)
    if (runner.y <= line) {
      runner.y = line
      runner.girder = landing.index
      runner.vy = 0
      if (runner.from - line > mercy.fallLimit) {
        runner.state = 'dead'
        return 'fell'
      }
      runner.state = 'ground'
      return 'landed'
    }
  }
  if (runner.y < -4) {
    runner.state = 'dead'
    return 'fell'
  }
  return null
}

function climb(runner: Runner, buttons: Buttons, dt: number): Step {
  const ladder = runner.ladder
  if (!ladder) {
    runner.state = 'ground'
    return null
  }
  const move = (buttons.up ? 1 : 0) - (buttons.down ? 1 : 0)
  runner.y += move * CLIMB * dt
  runner.stride += Math.abs(move * CLIMB * dt)
  if (runner.y >= ladder.top) {
    runner.y = ladder.top
    runner.girder = ladder.to
    runner.state = 'ground'
    runner.ladder = null
    return null
  }
  if (runner.y <= ladder.bottom) {
    runner.y = ladder.bottom
    runner.girder = ladder.from
    runner.state = 'ground'
    runner.ladder = null
    return null
  }
  return null
}

export function stepRunner(runner: Runner, tower: Tower, buttons: Buttons, dt: number, mercy: Mercy): Step {
  if (runner.state === 'ground') return ground(runner, tower, buttons, dt, mercy)
  if (runner.state === 'air') return air(runner, tower, dt, mercy)
  if (runner.state === 'climb') return climb(runner, buttons, dt)
  return null
}
