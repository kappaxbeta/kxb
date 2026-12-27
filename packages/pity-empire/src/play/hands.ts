import type { Desk } from './desk'

/**
 * Fingers, mouse and keys on the picture itself.
 *
 * One finger moves the ground, taps point at things, two fingers zoom and turn; a mouse
 * does the same with its wheel and its right button gives orders. While a
 * street is in hand a drag paves instead, and while somebody is being picked
 * out it draws a frame. Nothing here knows what any of that does to a war.
 */
const SLOP = 9
/** How far two fingers turn before the view does, or every pinch would leave the city a little crooked. */
const GRIP = 0.14
const KEYS: Record<string, [number, number]> = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }

type Finger = { x: number; y: number; fromX: number; fromY: number; moved: boolean; button: number }

export function giveHands(element: HTMLElement, desk: Desk): () => void {
  const fingers = new Map<number, Finger>()
  const held = new Set<string>()
  let doing: 'pan' | 'paint' | 'box' | 'spin' | 'pinch' | null = null
  let twisted = 0
  let lastTap = { at: 0, x: 0, y: 0 }

  const down = (event: PointerEvent) => {
    if (event.target !== element && !(event.target instanceof HTMLCanvasElement)) return
    element.setPointerCapture(event.pointerId)
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY, fromX: event.clientX, fromY: event.clientY, moved: false, button: event.button })
    if (fingers.size > 1) {
      // A second finger means "look elsewhere", not "pave from here to there".
      if (doing === 'paint') desk.set({ stroke: [], spot: null })
      if (doing === 'box') desk.frame(null, false)
      doing = 'pinch'
      twisted = 0
      for (const one of fingers.values()) one.moved = true
      return
    }
    doing = event.button === 2 || event.button === 1 ? 'spin' : desk.painting ? 'paint' : desk.boxing || event.shiftKey ? 'box' : 'pan'
    if (doing === 'paint') desk.paint(event.clientX, event.clientY)
  }

  const move = (event: PointerEvent) => {
    const one = fingers.get(event.pointerId)
    if (!one) {
      if (event.pointerType === 'mouse' && desk.busyHands) desk.hover(event.clientX, event.clientY)
      return
    }
    const before = { x: one.x, y: one.y }
    if (doing === 'pinch' && fingers.size >= 2) {
      const [a, b] = [...fingers.values()]
      const span = Math.hypot(a.x - b.x, a.y - b.y)
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      const lean = Math.atan2(b.y - a.y, b.x - a.x)
      one.x = event.clientX
      one.y = event.clientY
      const now = Math.hypot(a.x - b.x, a.y - b.y)
      if (span > 10 && now > 10) desk.theatre?.eye.zoom(span / now)
      desk.theatre?.drag(mid.x, mid.y, (a.x + b.x) / 2, (a.y + b.y) / 2)
      // Fingers nearly touching have no direction worth the name.
      if (span > 40 && now > 40) {
        const by = Math.atan2(b.y - a.y, b.x - a.x) - lean
        const turned = Math.atan2(Math.sin(by), Math.cos(by))
        if (Math.abs(twisted) > GRIP) desk.theatre?.twist((a.x + b.x) / 2, (a.y + b.y) / 2, turned)
        else twisted += turned
      }
      return
    }
    one.x = event.clientX
    one.y = event.clientY
    if (!one.moved && Math.hypot(one.x - one.fromX, one.y - one.fromY) > SLOP) one.moved = true
    if (doing === 'paint') desk.paint(one.x, one.y)
    else if (!one.moved) return
    else if (doing === 'pan') desk.theatre?.drag(before.x, before.y, one.x, one.y)
    else if (doing === 'spin') desk.theatre?.eye.spin((before.x - one.x) * 0.006)
    else if (doing === 'box') desk.frame([one.fromX, one.fromY, one.x, one.y], false)
  }

  const up = (event: PointerEvent) => {
    const one = fingers.get(event.pointerId)
    if (!one) return
    fingers.delete(event.pointerId)
    const was = doing
    if (fingers.size > 0) return
    doing = null
    if (event.type === 'pointercancel') {
      if (was === 'paint') desk.set({ stroke: [], spot: null })
      if (was === 'box') desk.frame(null, false)
      return
    }
    if (was === 'paint') return desk.lift()
    if (was === 'box' && one.moved) return desk.frame([one.fromX, one.fromY, event.clientX, event.clientY], true)
    if (one.moved || was === 'pinch') return
    const now = performance.now()
    const twice = now - lastTap.at < 330 && Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < 24
    lastTap = { at: twice ? 0 : now, x: event.clientX, y: event.clientY }
    desk.tap(event.clientX, event.clientY, { mouse: event.pointerType === 'mouse', add: event.shiftKey || event.ctrlKey || event.metaKey, twice, direct: one.button === 2 })
  }

  const wheel = (event: WheelEvent) => {
    event.preventDefault()
    desk.theatre?.eye.zoom(Math.exp(Math.max(-60, Math.min(60, event.deltaY)) * (event.ctrlKey ? 0.012 : 0.0022)))
  }
  const menu = (event: Event) => event.preventDefault()

  const typing = (event: KeyboardEvent) => event.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)
  const press = (event: KeyboardEvent) => {
    if (typing(event) || event.metaKey || event.ctrlKey || desk.read().view.ui.screen !== 'war') return
    const { ui, paused } = desk.read().view
    if (KEYS[event.code]) {
      held.add(event.code)
      // Space and arrows would scroll the page the game sits in.
      event.preventDefault()
    } else if (event.code === 'Space') {
      // On a button, space presses the button.
      if (event.target instanceof HTMLButtonElement) return
      event.preventDefault()
      desk.pace({ paused: !paused })
    } else if (event.code === 'Escape') {
      if (ui.tool) desk.take(null)
      else if (ui.chosen.size > 0) desk.choose([])
      else if (ui.building !== null || ui.panel) desk.set({ building: null, panel: null, rock: null })
      else desk.set({ panel: 'menu' })
    } else if (event.code === 'KeyB') desk.set({ panel: ui.panel === 'build' ? null : 'build', tab: 'surface' })
    else if (event.code === 'KeyG') desk.chooseKind(null)
    else if (event.code === 'Digit1') desk.visit(ui.planet, 'surface')
    else if (event.code === 'Digit2') desk.visit(ui.planet, 'orbit')
    else if (event.code === 'Digit3') desk.visit(ui.planet, 'galaxy')
    else if (event.code === 'KeyQ') desk.theatre?.eye.spin(-Math.PI / 4)
    else if (event.code === 'KeyE') desk.theatre?.eye.spin(Math.PI / 4)
  }
  const release = (event: KeyboardEvent) => void held.delete(event.code)
  const blur = () => held.clear()
  if (desk.theatre) {
    desk.theatre.onFrame = (dt) => {
      if (held.size === 0) return
      let [x, y] = [0, 0]
      for (const code of held) {
        x += KEYS[code][0]
        y += KEYS[code][1]
      }
      desk.theatre?.eye.push(x * dt, y * dt)
    }
  }

  element.addEventListener('pointerdown', down)
  element.addEventListener('pointermove', move)
  element.addEventListener('pointerup', up)
  element.addEventListener('pointercancel', up)
  element.addEventListener('wheel', wheel, { passive: false })
  element.addEventListener('contextmenu', menu)
  window.addEventListener('keydown', press)
  window.addEventListener('keyup', release)
  window.addEventListener('blur', blur)
  return () => {
    element.removeEventListener('pointerdown', down)
    element.removeEventListener('pointermove', move)
    element.removeEventListener('pointerup', up)
    element.removeEventListener('pointercancel', up)
    element.removeEventListener('wheel', wheel)
    element.removeEventListener('contextmenu', menu)
    window.removeEventListener('keydown', press)
    window.removeEventListener('keyup', release)
    window.removeEventListener('blur', blur)
  }
}
