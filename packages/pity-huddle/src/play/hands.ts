import type { Dir } from '../rules'
import type { Desk } from './desk'

/**
 * A finger or a mouse, anywhere on the room: a push that way tilts it that way.
 *
 * It counts as soon as it is long enough and not when it ends, and one finger
 * may push again without being lifted.
 */
const PUSH = 26

export function giveHands(element: HTMLElement, desk: Desk): () => void {
  let finger: { id: number; x: number; y: number; pushed: boolean } | null = null

  const down = (e: PointerEvent) => {
    if (finger || e.button !== 0) return
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY, pushed: false }
    element.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent) => {
    if (e.pointerId !== finger?.id) return
    const [dx, dy] = [e.clientX - finger.x, e.clientY - finger.y]
    // The second push of one finger asks for more, or a long swipe would be two.
    if (Math.max(Math.abs(dx), Math.abs(dy)) < PUSH * (finger.pushed ? 3.4 : 1)) return
    finger = { id: finger.id, x: e.clientX, y: e.clientY, pushed: true }
    const dir: Dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0
    desk.go(dir)
  }
  const up = (e: PointerEvent) => {
    if (e.pointerId === finger?.id) finger = null
  }
  element.addEventListener('pointerdown', down)
  element.addEventListener('pointermove', move)
  for (const end of ['pointerup', 'pointercancel'] as const) element.addEventListener(end, up)
  return () => {
    element.removeEventListener('pointerdown', down)
    element.removeEventListener('pointermove', move)
    for (const end of ['pointerup', 'pointercancel'] as const) element.removeEventListener(end, up)
  }
}
