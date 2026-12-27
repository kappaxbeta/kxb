import { GUEST_KINDS, TOWER_KINDS } from '../sim'
import type { Desk } from './desk'

/**
 * Fingers, mouse and keys on the picture itself.
 *
 * With something in hand a finger carries it and lets go where it should be;
 * with nothing in hand it looks around and points at things. A tower can also
 * be pulled straight off its button and out onto the board, which is why the
 * moves are listened for on the window: that finger went down somewhere else.
 */
const SLOP = 9
const KEYS: Record<string, [number, number]> = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }
type Finger = { x: number; y: number; fromX: number; fromY: number; moved: boolean; here: boolean }

export function giveHands(element: HTMLElement, desk: Desk): () => void {
  const fingers = new Map<number, Finger>()
  const held = new Set<string>()
  let pinching = false

  const down = (event: PointerEvent) => {
    desk.touch(event.pointerType === 'touch')
    const here = event.target === element || event.target instanceof HTMLCanvasElement
    const carried = event.target instanceof Element && event.target.closest('[data-carry]') !== null
    if (!here && !carried) return
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY, fromX: event.clientX, fromY: event.clientY, moved: false, here })
    if (here && fingers.size > 1) {
      // A second finger means "let me look", not "put it there".
      pinching = true
      desk.unhover()
    } else if (here && desk.holding) desk.hover(event.clientX, event.clientY)
  }

  const move = (event: PointerEvent) => {
    const one = fingers.get(event.pointerId)
    if (!one) {
      if (event.pointerType !== 'mouse' || !desk.holding) return
      if (event.target instanceof HTMLCanvasElement) desk.hover(event.clientX, event.clientY)
      else desk.unhover()
      return
    }
    const before = { x: one.x, y: one.y }
    if (pinching && fingers.size >= 2) {
      const [a, b] = [...fingers.values()]
      const span = Math.hypot(a.x - b.x, a.y - b.y)
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      one.x = event.clientX
      one.y = event.clientY
      const now = Math.hypot(a.x - b.x, a.y - b.y)
      if (span > 10 && now > 10) desk.theatre?.eye.zoom(span / now)
      desk.theatre?.drag(mid.x, mid.y, (a.x + b.x) / 2, (a.y + b.y) / 2)
      return
    }
    one.x = event.clientX
    one.y = event.clientY
    if (!one.moved && Math.hypot(one.x - one.fromX, one.y - one.fromY) > SLOP) one.moved = true
    if (desk.holding && (one.here || one.moved)) desk.hover(one.x, one.y)
    else if (one.moved && one.here) desk.theatre?.drag(before.x, before.y, one.x, one.y)
  }

  const up = (event: PointerEvent) => {
    const one = fingers.get(event.pointerId)
    if (!one) return
    fingers.delete(event.pointerId)
    if (pinching) {
      if (fingers.size === 0) pinching = false
      return
    }
    if (event.type === 'pointercancel') return desk.unhover()
    if (desk.holding) {
      // Let go over the board, and not back on the button it came from.
      const over = document.elementFromPoint(event.clientX, event.clientY)
      if (one.here || (one.moved && over instanceof HTMLCanvasElement)) desk.drop(event.clientX, event.clientY)
      else desk.unhover()
    } else if (one.here && !one.moved) desk.tap(event.clientX, event.clientY, event.pointerType === 'touch')
  }

  const wheel = (event: WheelEvent) => {
    if (desk.read().screen !== 'night') return
    event.preventDefault()
    desk.theatre?.eye.zoom(Math.exp(Math.max(-60, Math.min(60, event.deltaY)) * (event.ctrlKey ? 0.012 : 0.0022)))
  }
  const menu = (event: Event) => {
    event.preventDefault()
    if (desk.holding) desk.take(null)
  }

  const press = (event: KeyboardEvent) => {
    const typing = event.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)
    const { screen, window: open, view, aiming, tool } = desk.read()
    if (typing || event.metaKey || event.ctrlKey || screen !== 'night') return
    if (event.code === 'Escape') {
      if (tool || aiming) desk.take(null)
      else if (view?.chosen) desk.choose(null)
      else desk.openWindow(open ? null : 'menu')
      return
    }
    if (open) return
    const digit = /^Digit([1-6])$/.exec(event.code)
    if (KEYS[event.code]) {
      held.add(event.code)
      // Arrows would scroll the page the game sits in.
      event.preventDefault()
    } else if (event.code === 'Space') {
      if (event.target instanceof HTMLButtonElement) return
      event.preventDefault()
      desk.pause()
    } else if (digit && desk.side === 0) {
      const kind = TOWER_KINDS[Number(digit[1]) - 1]
      if (kind) desk.take(tool === kind ? null : kind)
    } else if (digit && desk.side === 1) desk.send(GUEST_KINDS[Number(digit[1]) - 1])
    else if (event.repeat) return
    else if (event.code === 'KeyR') desk.trick()
    else if (event.code === 'KeyG') desk.toGate(desk.read().gate === 0 ? 1 : 0)
    else if (event.code === 'KeyU') desk.upgrade()
    else if (event.code === 'KeyX') desk.sell()
  }
  const release = (event: KeyboardEvent) => void held.delete(event.code)
  const blur = () => held.clear()
  const pushing = window.setInterval(() => {
    if (held.size === 0) return
    let [x, y] = [0, 0]
    for (const code of held) {
      x += KEYS[code][0]
      y += KEYS[code][1]
    }
    desk.theatre?.eye.push(x * 0.02, y * 0.02)
  }, 16)

  window.addEventListener('pointerdown', down)
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', up)
  element.addEventListener('wheel', wheel, { passive: false })
  element.addEventListener('contextmenu', menu)
  window.addEventListener('keydown', press)
  window.addEventListener('keyup', release)
  window.addEventListener('blur', blur)
  return () => {
    window.clearInterval(pushing)
    window.removeEventListener('pointerdown', down)
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', up)
    element.removeEventListener('wheel', wheel)
    element.removeEventListener('contextmenu', menu)
    window.removeEventListener('keydown', press)
    window.removeEventListener('keyup', release)
    window.removeEventListener('blur', blur)
  }
}
