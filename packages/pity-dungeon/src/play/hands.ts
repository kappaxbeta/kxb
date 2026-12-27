import type { Desk } from './desk'

/**
 * Fingers on the floor: a swipe is a step that way, a press is a step to that
 * tile, and a pointer that only passes over says who somebody is.
 *
 * A swipe counts as soon as it is long enough and not when it ends, so it feels
 * like pushing somebody; and one finger may push again without being lifted.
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
    if (!finger) {
      if (e.pointerType === 'mouse') desk.hover(e.clientX, e.clientY)
      return
    }
    if (e.pointerId !== finger.id) return
    const [dx, dy] = [e.clientX - finger.x, e.clientY - finger.y]
    // The second push of one finger asks for more, or a long swipe would be two.
    if (Math.max(Math.abs(dx), Math.abs(dy)) < PUSH * (finger.pushed ? 2.6 : 1)) return
    finger = { id: finger.id, x: e.clientX, y: e.clientY, pushed: true }
    desk.go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0)
  }
  const up = (e: PointerEvent) => {
    if (e.pointerId !== finger?.id) return
    const { pushed } = finger
    finger = null
    if (!pushed && e.type === 'pointerup') desk.tap(e.clientX, e.clientY)
  }
  const leave = () => desk.unhover()

  element.addEventListener('pointerdown', down)
  element.addEventListener('pointermove', move)
  element.addEventListener('pointerup', up)
  element.addEventListener('pointercancel', up)
  element.addEventListener('pointerleave', leave)
  return () => {
    element.removeEventListener('pointerdown', down)
    element.removeEventListener('pointermove', move)
    element.removeEventListener('pointerup', up)
    element.removeEventListener('pointercancel', up)
    element.removeEventListener('pointerleave', leave)
  }
}
