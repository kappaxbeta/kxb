/**
 * One button, which is everything: Space and the keys near it, the left mouse
 * button, or a finger anywhere on the glass.
 *
 * It is down for as long as anything is, so a second finger landing does not
 * let go of the fish. A tap shorter than a frame still counts for one.
 */
export interface Input {
  /** Whether the button is down, or was at any time since the last call. */
  held(): boolean
  /** Let go of everything: a new game starts with empty hands. */
  release(): void
  dispose(): void
}

const KEYS = new Set(['Space', 'Enter', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS', 'KeyJ', 'KeyZ'])

export function attachInput(canvas: HTMLCanvasElement, host: { gesture(): void; enabled(): boolean }): Input {
  const down = new Set<string | number>()
  let tapped = false

  const press = (what: string | number) => {
    down.add(what)
    tapped = true
  }
  const pointerDown = (e: PointerEvent) => {
    host.gesture()
    if (!host.enabled() || e.button !== 0) return
    e.preventDefault()
    canvas.setPointerCapture?.(e.pointerId)
    press(e.pointerId)
  }
  const pointerUp = (e: PointerEvent) => down.delete(e.pointerId)
  const keyDown = (e: KeyboardEvent) => {
    // A browser shortcut is not a cast, and a focused button keeps its own Enter and Space.
    if (!host.enabled() || e.metaKey || e.ctrlKey || e.altKey || !KEYS.has(e.code)) return
    if (e.target instanceof HTMLButtonElement) return
    host.gesture()
    e.preventDefault()
    if (!e.repeat) press(e.code)
  }
  const keyUp = (e: KeyboardEvent) => down.delete(e.code)
  const release = () => {
    down.clear()
    tapped = false
  }
  // A long press is the whole game here, and must not open a menu.
  const menu = (e: Event) => {
    if (host.enabled()) e.preventDefault()
  }

  canvas.addEventListener('pointerdown', pointerDown)
  canvas.addEventListener('pointerup', pointerUp)
  canvas.addEventListener('pointercancel', pointerUp)
  canvas.addEventListener('contextmenu', menu)
  window.addEventListener('keydown', keyDown)
  window.addEventListener('keyup', keyUp)
  window.addEventListener('blur', release)

  return {
    held() {
      const was = tapped || down.size > 0
      tapped = false
      return host.enabled() && was
    },
    release,
    dispose() {
      canvas.removeEventListener('pointerdown', pointerDown)
      canvas.removeEventListener('pointerup', pointerUp)
      canvas.removeEventListener('pointercancel', pointerUp)
      canvas.removeEventListener('contextmenu', menu)
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', release)
    },
  }
}
