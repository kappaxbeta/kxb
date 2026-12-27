import type { Dir } from './grid'

/**
 * Hands: arrows or WASD, or a finger.
 *
 * A finger steers by swiping anywhere on the screen - not on the picker, it
 * is too small to put a thumb on - and a long drag keeps steering: every
 * eighteen pixels of travel is a fresh swipe, so a thumb can draw the route
 * round a corner without lifting. A direction is only a wish; the game holds
 * it until there is a turning to take it at.
 */
export interface Input {
  /** The latest direction asked for, once - null when nothing new. */
  take(): Dir | null
  /** Whether anybody has steered yet: what hides the hint. */
  used(): boolean
  dispose(): void
}

const KEYS: Record<string, Dir> = {
  ArrowUp: 0,
  KeyW: 0,
  ArrowLeft: 1,
  KeyA: 1,
  ArrowDown: 2,
  KeyS: 2,
  ArrowRight: 3,
  KeyD: 3,
}

const SWIPE = 18

export function attachInput(surface: HTMLElement, gesture: () => void, enabled: () => boolean): Input {
  let wish: Dir | null = null
  let touched = false
  let origin: { id: number; x: number; y: number } | null = null

  const ask = (dir: Dir) => {
    wish = dir
    touched = true
  }

  const down = (e: PointerEvent) => {
    gesture()
    if (!enabled()) return
    origin = { id: e.pointerId, x: e.clientX, y: e.clientY }
    surface.setPointerCapture?.(e.pointerId)
  }
  const move = (e: PointerEvent) => {
    if (!origin || e.pointerId !== origin.id || !enabled()) return
    const dx = e.clientX - origin.x
    const dy = e.clientY - origin.y
    if (Math.hypot(dx, dy) < SWIPE) return
    ask(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 1) : dy > 0 ? 2 : 0)
    origin = { id: e.pointerId, x: e.clientX, y: e.clientY }
  }
  const up = (e: PointerEvent) => {
    if (origin && e.pointerId === origin.id) origin = null
  }
  const key = (e: KeyboardEvent) => {
    const dir = KEYS[e.code]
    if (dir === undefined || !enabled()) return
    if (e.target instanceof HTMLElement && e.target.closest('input, textarea')) return
    e.preventDefault()
    gesture()
    ask(dir)
  }

  surface.addEventListener('pointerdown', down)
  surface.addEventListener('pointermove', move)
  surface.addEventListener('pointerup', up)
  surface.addEventListener('pointercancel', up)
  window.addEventListener('keydown', key)

  return {
    take() {
      const w = wish
      wish = null
      return w
    },
    used: () => touched,
    dispose() {
      surface.removeEventListener('pointerdown', down)
      surface.removeEventListener('pointermove', move)
      surface.removeEventListener('pointerup', up)
      surface.removeEventListener('pointercancel', up)
      window.removeEventListener('keydown', key)
    },
  }
}
