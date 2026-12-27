import type { Desk } from './desk'

/**
 * Keys, and one thumb. A finger put down anywhere on the picture is a stick
 * from there; a quick tap does whatever the first button offers.
 */
const KEYS: Record<string, [number, number]> = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }
const REACH = 56

export function giveHands(element: HTMLElement, desk: Desk, stick: HTMLElement): () => void {
  const held = new Set<string>()
  let finger: { id: number; x: number; y: number; at: number; moved: boolean } | null = null

  const keys = () => {
    if (finger) return
    let [x, z] = [0, 0]
    for (const code of held) {
      x += KEYS[code][0]
      z += KEYS[code][1]
    }
    const long = Math.hypot(x, z) || 1
    desk.want.x = x / long
    desk.want.z = z / long
  }
  const down = (event: PointerEvent) => {
    desk.sound.wake()
    if (finger || desk.read().screen !== 'village') return
    element.setPointerCapture(event.pointerId)
    finger = { id: event.pointerId, x: event.clientX, y: event.clientY, at: performance.now(), moved: false }
  }
  const move = (event: PointerEvent) => {
    if (finger?.id !== event.pointerId) return
    const [dx, dy] = [event.clientX - finger.x, event.clientY - finger.y]
    const far = Math.hypot(dx, dy)
    if (!finger.moved && far < 8) return
    if (!finger.moved) {
      finger.moved = true
      const box = element.getBoundingClientRect()
      Object.assign(stick.style, { opacity: '1', left: `${finger.x - box.left}px`, top: `${finger.y - box.top}px` })
    }
    const share = Math.min(1, far / REACH)
    desk.want.x = far > 0 ? (dx / far) * share : 0
    desk.want.z = far > 0 ? (dy / far) * share : 0
    stick.style.setProperty('--x', `${desk.want.x * REACH}px`)
    stick.style.setProperty('--y', `${desk.want.z * REACH}px`)
  }
  const up = (event: PointerEvent) => {
    if (finger?.id !== event.pointerId) return
    const tapped = !finger.moved && event.type === 'pointerup' && performance.now() - finger.at < 350
    finger = null
    stick.style.opacity = '0'
    desk.want.x = desk.want.z = 0
    keys()
    if (tapped) desk.press(0)
  }
  const typing = (event: KeyboardEvent) => event.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)
  const press = (event: KeyboardEvent) => {
    // Out of a letter, and only then out of the window it is written in.
    if (event.code === 'Escape' && typing(event)) return (event.target as HTMLElement).blur()
    if (typing(event) || event.metaKey || event.ctrlKey || event.altKey || desk.read().screen !== 'village') return
    // On a button, space and enter press the button.
    if (event.target instanceof HTMLButtonElement && (event.code === 'Space' || event.code === 'Enter')) return
    const { held: shape, panel, letter } = desk.read()
    if (KEYS[event.code]) {
      held.add(event.code)
      keys()
      event.preventDefault()
      return
    }
    if (event.repeat && !shape) return
    if (desk.read().bout) {
      const nth = /^Digit([1-9])$/.exec(event.code)
      if (nth) desk.duels.nth(Number(nth[1]) - 1)
      else if (event.code === 'KeyE' || event.code === 'Enter') desk.duels.end()
      else if (event.code === 'KeyM') desk.quiet()
      else if (event.code === 'KeyN') desk.band()
      return
    }
    const does: Record<string, () => void> = shape
      ? {
          KeyQ: () => desk.workshop.shape({ move: [0, -0.25, 0] }), KeyE: () => desk.workshop.shape({ move: [0, 0.25, 0] }), KeyR: () => desk.workshop.shape({ turn: 1 }), KeyC: () => desk.workshop.copy(), KeyG: () => desk.workshop.combine(),
          Backspace: () => desk.workshop.scrap(), Delete: () => desk.workshop.scrap(), Enter: () => desk.letGo(), Escape: () => desk.letGo(),
          Equal: () => desk.workshop.shape({ size: 1 }), Minus: () => desk.workshop.shape({ size: -1 }),
        }
      : {
          Space: () => desk.jump(), KeyE: () => (panel === 'talk' ? desk.panel('talk') : desk.press(0)), KeyF: () => desk.press(1), Digit1: () => desk.answer(0), Digit2: () => desk.answer(1), KeyR: () => desk.spin(), KeyZ: () => desk.lay('sit'), KeyX: () => desk.lay('lie'), KeyC: () => desk.boogie(),
          KeyI: () => desk.panel('pockets'), KeyB: () => desk.panel('lab'), KeyL: () => desk.panel('mail'), KeyO: () => desk.panel('friends'), KeyM: () => desk.quiet(), KeyN: () => desk.band(), KeyT: () => desk.panel('stash'), Escape: () => (letter !== null ? desk.mail.open(null) : panel ? desk.panel(panel) : desk.take(null)),
        }
    if (!does[event.code]) return
    event.preventDefault()
    does[event.code]()
  }
  const release = (event: KeyboardEvent) => {
    held.delete(event.code)
    keys()
  }
  const gone = () => {
    held.clear()
    finger = null
    stick.style.opacity = '0'
    desk.want.x = desk.want.z = 0
  }
  const menu = (event: Event) => event.preventDefault()

  element.addEventListener('pointerdown', down)
  element.addEventListener('pointermove', move)
  element.addEventListener('pointerup', up)
  element.addEventListener('pointercancel', up)
  element.addEventListener('contextmenu', menu)
  window.addEventListener('keydown', press)
  window.addEventListener('keyup', release)
  window.addEventListener('blur', gone)
  return () => {
    element.removeEventListener('pointerdown', down)
    element.removeEventListener('pointermove', move)
    element.removeEventListener('pointerup', up)
    element.removeEventListener('pointercancel', up)
    element.removeEventListener('contextmenu', menu)
    window.removeEventListener('keydown', press)
    window.removeEventListener('keyup', release)
    window.removeEventListener('blur', gone)
  }
}
