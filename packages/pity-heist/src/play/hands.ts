/**
 * One thumb, or a mouse, or keys.
 *
 * Put a thumb down anywhere and that is where the stick is; push it and you
 * walk. A tap that never became a push points at the floor, which only means
 * something to Eyes. The keys are for desks.
 */
const REACH = 54
const SLOP = 10
const TAP = 320
const KEYS: Record<string, [number, number]> = {
  KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
}

export type Doing = { walk: (x: number, y: number) => void; tap: (x: number, y: number) => void; drop: () => void; touched: () => void }

export function giveHands(element: HTMLElement, { walk, tap, drop, touched }: Doing): () => void {
  const keys = new Set<string>()
  let thumb: { id: number; x: number; y: number; at: number; pushed: boolean } | null = null
  const stick = document.createElement('div')
  stick.dataset.stick = ''
  stick.hidden = true
  const knob = document.createElement('span')
  stick.append(knob)
  element.append(stick)

  const byKeys = () => {
    let [x, y] = [0, 0]
    for (const code of keys) {
      x += KEYS[code][0]
      y += KEYS[code][1]
    }
    const long = Math.hypot(x, y) || 1
    walk(x / long, y / long)
  }
  const down = (event: PointerEvent) => {
    touched()
    if (thumb || event.button > 0) return
    element.setPointerCapture(event.pointerId)
    thumb = { id: event.pointerId, x: event.clientX, y: event.clientY, at: performance.now(), pushed: false }
  }
  const move = (event: PointerEvent) => {
    if (thumb?.id !== event.pointerId) return
    const [dx, dy] = [event.clientX - thumb.x, event.clientY - thumb.y]
    const long = Math.hypot(dx, dy)
    if (!thumb.pushed && long < SLOP) return
    if (!thumb.pushed) {
      thumb.pushed = true
      const box = element.getBoundingClientRect()
      stick.style.left = `${thumb.x - box.left}px`
      stick.style.top = `${thumb.y - box.top}px`
      stick.hidden = false
    }
    const out = Math.min(1, long / REACH)
    // Creeping is allowed, but a thumb that means "go" gets all of it.
    const push = out > 0.7 ? 1 : out
    walk((dx / (long || 1)) * push, (dy / (long || 1)) * push)
    knob.style.transform = `translate(${(dx / (long || 1)) * out * REACH}px, ${(dy / (long || 1)) * out * REACH}px)`
  }
  const up = (event: PointerEvent) => {
    if (thumb?.id !== event.pointerId) return
    if (!thumb.pushed && event.type === 'pointerup' && performance.now() - thumb.at < TAP) tap(event.clientX, event.clientY)
    thumb = null
    stick.hidden = true
    byKeys()
  }
  const press = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || (event.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName))) return
    if (KEYS[event.code]) {
      event.preventDefault()
      keys.add(event.code)
      byKeys()
    } else if (event.code === 'KeyE' || (event.code === 'Space' && !(event.target instanceof HTMLButtonElement))) {
      event.preventDefault()
      if (!event.repeat) drop()
    }
  }
  const release = (event: KeyboardEvent) => {
    if (keys.delete(event.code)) byKeys()
  }
  const blur = () => {
    keys.clear()
    byKeys()
  }
  const menu = (event: Event) => event.preventDefault()

  element.addEventListener('pointerdown', down)
  element.addEventListener('pointermove', move)
  element.addEventListener('pointerup', up)
  element.addEventListener('pointercancel', up)
  element.addEventListener('contextmenu', menu)
  window.addEventListener('keydown', press)
  window.addEventListener('keyup', release)
  window.addEventListener('blur', blur)
  return () => {
    stick.remove()
    element.removeEventListener('pointerdown', down)
    element.removeEventListener('pointermove', move)
    element.removeEventListener('pointerup', up)
    element.removeEventListener('pointercancel', up)
    element.removeEventListener('contextmenu', menu)
    window.removeEventListener('keydown', press)
    window.removeEventListener('keyup', release)
    window.removeEventListener('blur', blur)
  }
}
