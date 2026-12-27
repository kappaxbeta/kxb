import { IDLE, type Controls, type Ship } from './ship'
import { toField, type View } from './view'

/**
 * Hands on the ship: keys, a mouse, or two thumbs.
 *
 * Keys: left and right (or A/D) turn, up (W) burns, Space fires for as long
 * as it is held, down (S) or Shift warps.
 *
 * Mouse: the nose follows the pointer, the left button fires, the right one
 * burns. Touching a turn key hands the nose back to the keys, and moving the
 * mouse again takes it.
 *
 * Touch: the left half of the glass is a stick that appears where the thumb
 * lands - lean it and the nose swings that way, push it past the ring and
 * the engine burns - and anywhere on the right half fires. The warp is a
 * button of its own (./hud), because there is no third thumb.
 */
export interface Stick {
  /** CSS pixels from the canvas's corner: where the thumb landed, and where it is. */
  x: number
  y: number
  dx: number
  dy: number
}

export interface Input {
  controls(ship: Ship): Controls
  /** Ask for a warp on the next frame. */
  warp(): void
  /** A gamepad's stick, -1 to 1 each way. */
  lean(x: number, y: number): void
  /** The thumb stick, while there is a thumb on it. */
  stick(): Stick | null
  /** Let go of everything: a new game starts with empty hands. */
  release(): void
  dispose(): void
}

const LEFT = new Set(['ArrowLeft', 'KeyA'])
const RIGHT = new Set(['ArrowRight', 'KeyD'])
const BURN = new Set(['ArrowUp', 'KeyW'])
const FIRE = new Set(['Space', 'KeyJ', 'KeyZ'])
const WARP = new Set(['ArrowDown', 'KeyS', 'ShiftLeft', 'ShiftRight'])
const OURS = [LEFT, RIGHT, BURN, FIRE, WARP]

/** How far a thumb leans before the nose listens, and before the engine does. */
export const STICK_DEAD = 9
export const STICK_RING = 40

export function attachInput(
  canvas: HTMLCanvasElement,
  host: { view(): View; gesture(): void; enabled(): boolean },
): Input {
  const keys = new Set<string>()
  /** Where the mouse is pointing, in CSS pixels, while it has the nose. */
  let aim: { x: number; y: number } | null = null
  let buttons = 0
  let stick: (Stick & { id: number }) | null = null
  const triggers = new Set<number>()
  let warping = false
  /** A gamepad's stick, where a thumb would be: a share of the ring. */
  let push = { x: 0, y: 0 }

  const at = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top, left: e.clientX - r.left < r.width / 2 }
  }

  const down = (e: PointerEvent) => {
    host.gesture()
    if (!host.enabled()) return
    e.preventDefault()
    canvas.setPointerCapture?.(e.pointerId)
    const p = at(e)
    if (e.pointerType === 'mouse') {
      buttons = e.buttons
      aim = p
    } else if (p.left && !stick) stick = { id: e.pointerId, x: p.x, y: p.y, dx: 0, dy: 0 }
    else triggers.add(e.pointerId)
  }
  const move = (e: PointerEvent) => {
    if (!host.enabled()) return
    const p = at(e)
    if (e.pointerType === 'mouse') {
      buttons = e.buttons
      aim = p
    } else if (stick?.id === e.pointerId) {
      stick.dx = p.x - stick.x
      stick.dy = p.y - stick.y
    }
  }
  const up = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') buttons = e.type === 'pointercancel' ? 0 : e.buttons
    if (stick?.id === e.pointerId) stick = null
    triggers.delete(e.pointerId)
  }
  // The right button burns, so it must not open a menu.
  const menu = (e: Event) => {
    if (host.enabled()) e.preventDefault()
  }

  const keyDown = (e: KeyboardEvent) => {
    // A browser shortcut is not a move.
    if (!host.enabled() || e.metaKey || e.ctrlKey || e.altKey) return
    if (!OURS.some(set => set.has(e.code))) return
    host.gesture()
    // The page must not scroll under a game played with arrows and Space.
    e.preventDefault()
    if (e.repeat) return
    keys.add(e.code)
    if (LEFT.has(e.code) || RIGHT.has(e.code)) aim = null
    if (WARP.has(e.code)) warping = true
  }
  const keyUp = (e: KeyboardEvent) => keys.delete(e.code)
  const release = () => {
    keys.clear()
    triggers.clear()
    buttons = 0
    stick = null
    aim = null
    warping = false
    push = { x: 0, y: 0 }
  }

  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('contextmenu', menu)
  window.addEventListener('keydown', keyDown)
  window.addEventListener('keyup', keyUp)
  window.addEventListener('blur', release)

  const has = (set: Set<string>) => [...set].some(k => keys.has(k))

  return {
    controls(ship) {
      if (!host.enabled()) return IDLE
      const warp = warping
      warping = false
      let heading: number | null = null
      let thrust = has(BURN) || (buttons & 2) !== 0 ? 1 : 0
      if (stick) {
        const lean = Math.hypot(stick.dx, stick.dy)
        if (lean > STICK_DEAD) heading = Math.atan2(stick.dy, stick.dx)
        if (lean > STICK_RING) thrust = 1
      } else if (push.x || push.y) {
        heading = Math.atan2(push.y, push.x)
        if (Math.hypot(push.x, push.y) > 0.8) thrust = 1
      } else if (aim) {
        // The straight way to the pointer, not the short way round: the nose must point at the cursor.
        const p = toField(host.view(), aim.x, aim.y)
        if (Math.hypot(p.x - ship.x, p.y - ship.y) > 6) heading = Math.atan2(p.y - ship.y, p.x - ship.x)
      }
      return {
        turn: (has(RIGHT) ? 1 : 0) - (has(LEFT) ? 1 : 0),
        heading,
        thrust,
        fire: has(FIRE) || (buttons & 1) !== 0 || triggers.size > 0,
        warp,
      }
    },
    warp() {
      if (host.enabled()) warping = true
    },
    lean(x, y) {
      push = { x, y }
      // The mouse had the nose until now.
      aim = null
    },
    stick: () => stick,
    release,
    dispose() {
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('contextmenu', menu)
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', release)
    },
  }
}
