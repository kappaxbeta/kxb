import { FIELD_W } from './field'
import type { Controls } from './game'
import { toField, type View } from './view'

/**
 * Hands on the cannon: keys, a mouse, or a thumb.
 *
 * Keys: arrows or A/D slide, Space (or up, W, Z) fires - hold it and it keeps
 * firing as fast as the cannon reloads.
 *
 * Pointer: the cannon slides to wherever you point. A mouse steers just by
 * hovering and fires while a button is down; a finger steers and fires for
 * as long as it is on the glass, so a phone plays with one thumb. Touching a
 * key hands steering back to the keys.
 */
export interface Input {
  controls(): Controls
  /** Pointer position, -1 to 1 each way from the middle: what slides the sheen. */
  tilt: { x: number; y: number }
  dispose(): void
}

const LEFT = new Set(['ArrowLeft', 'KeyA'])
const RIGHT = new Set(['ArrowRight', 'KeyD'])
const FIRE = new Set(['Space', 'ArrowUp', 'KeyW', 'KeyZ', 'KeyJ'])

export function attachInput(
  canvas: HTMLCanvasElement,
  host: { view(): View; gesture(): void; enabled(): boolean },
): Input {
  const keys = new Set<string>()
  const tilt = { x: 0, y: 0 }
  let target: number | null = null
  let pressing = 0

  const point = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    const sx = e.clientX - r.left
    const sy = e.clientY - r.top
    tilt.x = (sx / Math.max(r.width, 1)) * 2 - 1
    tilt.y = (sy / Math.max(r.height, 1)) * 2 - 1
    const [x] = toField(host.view(), sx, sy)
    return Math.max(0, Math.min(FIELD_W, x))
  }

  const down = (e: PointerEvent) => {
    host.gesture()
    if (!host.enabled()) return
    canvas.setPointerCapture?.(e.pointerId)
    pressing++
    target = point(e)
    e.preventDefault()
  }
  const move = (e: PointerEvent) => {
    const x = point(e)
    if (!host.enabled()) return
    if (e.pointerType === 'mouse' || pressing > 0) target = x
  }
  const up = () => {
    pressing = Math.max(0, pressing - 1)
  }

  const keyDown = (e: KeyboardEvent) => {
    if (!host.enabled()) return
    if (LEFT.has(e.code) || RIGHT.has(e.code) || FIRE.has(e.code)) {
      host.gesture()
      keys.add(e.code)
      if (!FIRE.has(e.code)) target = null
      // The page must not scroll under a game being played with arrows and Space.
      e.preventDefault()
    }
  }
  const keyUp = (e: KeyboardEvent) => keys.delete(e.code)
  const blur = () => {
    keys.clear()
    pressing = 0
  }

  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  window.addEventListener('keydown', keyDown)
  window.addEventListener('keyup', keyUp)
  window.addEventListener('blur', blur)

  const has = (set: Set<string>) => [...set].some(k => keys.has(k))

  return {
    tilt,
    controls() {
      if (!host.enabled()) return { move: 0, target: null, fire: false }
      return {
        move: (has(RIGHT) ? 1 : 0) - (has(LEFT) ? 1 : 0),
        target,
        fire: has(FIRE) || pressing > 0,
      }
    },
    dispose() {
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', blur)
    },
  }
}
