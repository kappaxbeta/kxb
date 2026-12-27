import { mine } from '../net'
import { facingMiddle, swap } from '../rules'
import type { Stage } from '../scene'
import { help, level } from './assist'
import { lowAhead } from './hop'

/**
 * What your hands are doing, whichever kind of hands they are.
 *
 * The keyboard, the mouse and the thumbs all write in here, and once a frame
 * `steer` turns it into the same `Drive` a bot fills in. Where you are looking
 * is kept here rather than on the body, because it has to answer the mouse at
 * once and not at the next step of the match.
 */

export type Hands = {
  ahead: number
  aside: number
  /** -1 to 1: how hard the walking thumb is turning you, right being positive. A rate, not a place. */
  turning: number
  yaw: number
  pitch: number
  /** A second thumb is dragging the view about, and wants it left where it is put. */
  looking: boolean
  fire: boolean
  /** Latched by the press and spent by the next step, so a quick tap still jumps. */
  jump: boolean
  zoom: boolean
  swap: boolean
  /** Thumbs rather than a mouse: aim gets a little help (./assist). */
  touch: boolean
  /** A gamepad with a stick for the eyes: the same help in finding them, and none in pulling the trigger. */
  pad: boolean
  /** What ./assist last said to multiply turning by, for whoever turns the head themselves. */
  ease: number
}

export const newHands = (): Hands => ({
  ahead: 0,
  aside: 0,
  turning: 0,
  yaw: 0,
  pitch: 0,
  looking: false,
  fire: false,
  jump: false,
  zoom: false,
  swap: false,
  touch: false,
  pad: false,
  ease: 1,
})

/** Says what kind of hands these are. The last thing that touched the game is right. */
export function becomeThumbs(hands: Hands, thumbs: boolean): void {
  hands.touch = thumbs
  if (hands.pad) hands.looking = false
  hands.pad = false
}
/** The same for a gamepad. With one stick it is a thumb; with two it is something of its own. */
export function becomeStick(hands: Hands, single: boolean): void {
  hands.touch = single
  hands.pad = !single
  hands.looking = !single
}

export function letGo(hands: Hands): void {
  hands.ahead = 0
  hands.aside = 0
  hands.turning = 0
  hands.looking = false
  hands.fire = false
  hands.jump = false
  hands.zoom = false
  hands.swap = false
}

const MOST_PITCH = 1.5
const SENSITIVITY = 0.0021

/** Radians a second with the thumb all the way over: a full turn in a little over two. */
const TURN_RATE = 2.9
/** Sideways lean that is only an unsteady thumb. Without it nobody can walk straight. */
const STEADY = 0.2

/**
 * One thumb, both jobs: up and down walks, left and right turns.
 *
 * Like steering a car, and unlike a stick that sidesteps: wherever you are
 * walking is where you are looking, so there is nothing for the other thumb to
 * keep up with. The turn starts gently and gets quick near the edge.
 */
export function steerWith(hands: Hands, x: number, y: number): void {
  const lean = Math.max(0, (Math.abs(x) - STEADY) / (1 - STEADY))
  hands.turning = Math.sign(x) * lean ** 1.4
  hands.ahead = Math.max(-1, Math.min(1, -y * 1.35))
  hands.aside = 0
}

/** Turns the head by some pixels of mouse or thumb. Slower down the sights, by as much as they magnify. */
export function turn(hands: Hands, dx: number, dy: number, speed = 1): void {
  const rate = SENSITIVITY * speed * (hands.zoom ? 0.42 : 1)
  hands.yaw -= dx * rate
  hands.pitch = Math.min(MOST_PITCH, Math.max(-MOST_PITCH, hands.pitch - dy * rate))
}

export function steer(stage: Stage, hands: Hands, dt: number): void {
  const you = mine(stage.session)
  const zooming = hands.zoom && you?.alive === true
  stage.zoom += ((zooming ? 1 : 0) - stage.zoom) * Math.min(1, dt * 12)
  if (!you || !stage.eyes) return
  if (hands.swap) swap(you)
  hands.swap = false
  let helped = false
  hands.ease = 1
  if ((hands.touch || hands.pad) && you.alive) {
    const { match } = stage.session
    const target = help(match, you, hands, dt)
    helped = hands.touch && target.fire
    hands.ease = target.ease
    // With a second stick the head has been turned already.
    if (hands.touch) hands.yaw -= hands.turning * TURN_RATE * target.ease * dt
    // Nobody is holding the view up or down, so with nobody to look at it comes back to level.
    if (!target.found && !hands.looking) level(hands, dt)
    if (hands.ahead > 0.4 && lowAhead(match.island, you.body, hands.yaw)) hands.jump = true
  }
  const { drive } = you
  drive.ahead = hands.ahead
  drive.aside = hands.aside
  drive.yaw = hands.yaw
  drive.pitch = hands.pitch
  drive.fire = hands.fire || helped
  if (hands.jump) drive.jump = true
  hands.jump = false
}

/**
 * After the match has moved: arriving somewhere new points you inland.
 *
 * Worked out from where you stand rather than read off the body, which by now
 * has already been turned back to wherever these hands were last looking.
 */
export function settleHands(stage: Stage, hands: Hands): void {
  const { me } = stage.session
  for (const cue of stage.cues) {
    if (cue.type !== 'arrived' || cue.who !== me.id) continue
    const you = mine(stage.session)
    if (!you) continue
    hands.yaw = facingMiddle(you.body)
    hands.pitch = 0
  }
}
