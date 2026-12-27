import { clamp, FLAP, GLIDE_FALL, GLIDE_TIME, GRAVITY, JUMP, middleAt, regionAt, regionIndex, SIDE, speedAt, standsAt, topAt } from '../course'
import { bottomAt, fall, landsWithin, over, stand } from './feet'
import type { Hands } from './hands'
import { catchFall, ride } from './rescue'
import { farOf, type Run } from './state'
import { touchThings } from './things'

export const STEP = 1 / 120

/** Still a jump this long after running off the end. */
const LATE = 0.11
/** And this long before landing. */
const EARLY = 0.15
const DUCK = 0.62
/** How close to a wall counts as on it. */
const ON_WALL = 0.85
/** Where he runs, measured from the face of it. */
const OFF_WALL = 0.45

/** One step of a run. Always the same length, so a run is the same on every machine. */
export function step(run: Run, hands: Hands): void {
  if (run.phase !== 'going') return
  const dt = STEP
  run.t += dt
  run.dazed = Math.max(0, run.dazed - dt)
  run.kick = Math.max(0, run.kick - dt)
  run.ducking = Math.max(0, run.ducking - dt)
  run.early = Math.max(0, run.early - dt)

  if (run.lift) {
    hands.jump = hands.duck = false
    ride(run, dt)
  } else move(run, hands, dt)

  touchThings(run)
  run.course.reach(run.s + 170)
  run.course.forget(run.s - 30)
  const region = regionIndex(run.s)
  if (region > run.region) {
    run.region = region
    const { id, name } = regionAt(run.s)
    run.cues.push({ type: 'region', id, name })
  }
}

function move(run: Run, hands: Hands, dt: number): void {
  const was = { s: run.s, x: run.x, y: run.y }
  press(run, hands)
  sideways(run, hands, dt)

  const pace = run.stopped ? 0 : speedAt(run.s) * (run.dazed > 0 ? 0.55 : 1)
  run.speed += (pace - run.speed) * Math.min(1, dt * (run.dazed > 0 || run.stopped ? 14 : 5))
  run.s += run.speed * dt

  if (run.ground) walk(run, dt)
  else fly(run, hands, was, dt)

  if (!run.ground && !run.wall && run.y < bottomAt(run)) catchFall(run)
}

/** What the presses mean depends on what is under him. */
function press(run: Run, hands: Hands): void {
  if (hands.jump) {
    hands.jump = false
    run.early = EARLY
  }
  if (run.early > 0 && !run.stopped) {
    if (run.ground || run.aloft < LATE) jump(run, 'ground')
    else if (run.wall) jump(run, 'wall')
    else if (run.flaps > 0 && run.early === EARLY && !landsWithin(run, EARLY)) {
      run.flaps -= 1
      run.early = 0
      run.vy = FLAP
      run.cues.push({ type: 'flap' })
    }
  }
  if (hands.duck) {
    hands.duck = false
    if (run.stopped) return
    run.ducking = DUCK
    run.wall = null
    if (!run.ground) run.vy = Math.min(run.vy, -18)
    run.cues.push({ type: 'duck' })
  }
}

function jump(run: Run, from: 'ground' | 'wall'): void {
  if (from === 'wall' && run.wall) {
    run.vx = -run.wall.side * 7.5
    run.kick = 0.22
  }
  run.ground = null
  run.wall = null
  run.vy = JUMP
  run.early = 0
  run.ducking = 0
  run.aloft = LATE
  run.cues.push({ type: 'jump', from })
}

function sideways(run: Run, hands: Hands, dt: number): void {
  if (run.wall) return
  const want = hands.aim !== null ? clamp((hands.aim - run.x) * 11, -SIDE * 1.15, SIDE * 1.15) : hands.steer * SIDE
  const grip = run.kick > 0 ? 2 : run.ground ? 16 : 11
  run.vx += (want - run.vx) * Math.min(1, dt * grip)
  run.x += run.vx * dt
  // Walls are solid from the side one is meant to be on.
  for (const wall of run.course.walls) {
    if (run.s < wall.s0 || run.s > wall.s1 || run.y > wall.y1 || run.y < wall.y0) continue
    const room = (wall.x - run.x) * wall.side
    if (room < OFF_WALL && room > -1) run.x = wall.x - wall.side * OFF_WALL
  }
}

function walk(run: Run, dt: number): void {
  const slab = run.ground
  if (!slab) return
  // He rides along with what he is standing on.
  if (slab.sway) run.x += middleAt(slab, run.t) - middleAt(slab, run.t - dt)
  run.aloft = 0
  if (standsAt(slab, run.t) && over(slab, run.s, run.x, run.t)) {
    run.y = topAt(slab, run.s)
    return
  }
  // Onto the next one, if they touch.
  const next = run.course.slabs.find((one) => one !== slab && standsAt(one, run.t) && over(one, run.s, run.x, run.t) && Math.abs(topAt(one, run.s) - run.y) < 0.35)
  if (next) return stand(run, next)
  run.ground = null
  run.vy = 0
}

function fly(run: Run, hands: Hands, was: { s: number; x: number; y: number }, dt: number): void {
  run.aloft += dt
  if (run.wall) {
    const { wall } = run
    const away = hands.aim !== null ? (wall.x - hands.aim) * wall.side > 2.2 : hands.steer * wall.side < -0.5
    run.x = wall.x - wall.side * OFF_WALL
    run.vy = Math.max(-3, run.vy - 5 * dt)
    run.y += run.vy * dt
    if (run.s > wall.s1 || away || run.y < wall.y0) {
      run.wall = null
      // The end of a wall is an edge like any other.
      run.aloft = 0
    }
    return
  }
  run.gliding = hands.hold && run.flaps === 0 && run.vy <= -GLIDE_FALL && run.glide > 0 && !run.stopped && run.ducking <= 0
  if (run.gliding) {
    run.glide -= dt
    run.vy += (-GLIDE_FALL - run.vy) * Math.min(1, dt * 14)
  } else {
    // Letting go early makes a small jump of it.
    const heavy = run.vy > 0 && !hands.hold && run.vy < JUMP * 0.75 ? 1.5 : 1
    run.vy = Math.max(-24, run.vy - GRAVITY * heavy * dt)
  }
  run.y += run.vy * dt
  fall(run, was)
  if (run.ground || run.stopped) return
  for (const wall of run.course.walls) {
    const room = (wall.x - run.x) * wall.side
    if (run.s < wall.s0 || run.s > wall.s1 || run.y < wall.y0 || run.y > wall.y1 || room > ON_WALL || room < 0 || run.kick > 0) continue
    run.wall = wall
    run.vy = clamp(run.vy, 1.5, 4)
    run.vx = 0
    run.flaps = 1
    run.glide = GLIDE_TIME
    run.gliding = false
    run.ducking = 0
    run.cues.push({ type: 'wall' })
    return
  }
}

export { farOf }
