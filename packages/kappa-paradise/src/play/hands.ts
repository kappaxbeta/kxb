/**
 * One thumb, or keys.
 *
 * Put a thumb down anywhere on the village and that is where the stick is;
 * push it and you walk. Everything else is a button on the screen, with a key
 * for whoever is at a desk: E or space for the big one, Q for the small one, Z
 * to sit, X to lie down, C to dance, and the numbers for the pockets.
 */
const REACH = 56
const SLOP = 8
const KEYS: Record<string, [number, number]> = {
  KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
}

export interface Doing {
  walk: (x: number, z: number) => void
  act: () => void
  other: () => void
  pose: (pose: 'sit' | 'lie' | 'dance') => void
  hold: (index: number) => void
  hush: () => void
  touched: () => void
}

export function giveHands(element: HTMLElement, doing: Doing): () => void {
  const keys = new Set<string>()
  let thumb: { id: number; x: number; y: number; pushed: boolean } | null = null
  const stick = document.createElement('div')
  stick.dataset.stick = ''
  stick.hidden = true
  const knob = document.createElement('span')
  stick.append(knob)
  element.append(stick)

  const byKeys = () => {
    let [x, z] = [0, 0]
    for (const code of keys) {
      x += KEYS[code][0]
      z += KEYS[code][1]
    }
    const long = Math.hypot(x, z) || 1
    doing.walk(x / long, z / long)
  }
  const down = (event: PointerEvent) => {
    doing.touched()
    if (thumb || event.button > 0) return
    element.setPointerCapture(event.pointerId)
    thumb = { id: event.pointerId, x: event.clientX, y: event.clientY, pushed: false }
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
    // Strolling is allowed, but a thumb that means "go" gets all of it.
    const push = out > 0.7 ? 1 : Math.max(0.35, out)
    doing.walk((dx / (long || 1)) * push, (dy / (long || 1)) * push)
    knob.style.transform = `translate(${(dx / (long || 1)) * out * REACH}px, ${(dy / (long || 1)) * out * REACH}px)`
  }
  const up = (event: PointerEvent) => {
    if (thumb?.id !== event.pointerId) return
    thumb = null
    stick.hidden = true
    byKeys()
  }
  const press = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey || (event.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName))) return
    if (KEYS[event.code]) {
      event.preventDefault()
      keys.add(event.code)
      byKeys()
      return
    }
    if (event.repeat) return
    const onButton = event.target instanceof HTMLButtonElement
    if (event.code === 'KeyE' || (!onButton && (event.code === 'Space' || event.code === 'Enter'))) doing.act()
    else if (event.code === 'KeyQ') doing.other()
    else if (event.code === 'KeyZ') doing.pose('sit')
    else if (event.code === 'KeyX') doing.pose('lie')
    else if (event.code === 'KeyC') doing.pose('dance')
    else if (event.code === 'Escape') doing.hush()
    else if (/^Digit\d$/.test(event.code)) doing.hold((Number(event.code.slice(5)) + 9) % 10)
    else return
    event.preventDefault()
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
