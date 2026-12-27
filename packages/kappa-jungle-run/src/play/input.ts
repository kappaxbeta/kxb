import type { Desk } from './desk'

const LEFT = new Set(['ArrowLeft', 'KeyA'])
const RIGHT = new Set(['ArrowRight', 'KeyD'])
const JUMP = new Set(['Space', 'ArrowUp', 'KeyW'])
const DUCK = new Set(['ArrowDown', 'KeyS'])

/** Metres across the course for a thumb that goes across the whole screen. Capped, because a desktop is wide. */
const ACROSS = 15
const FLICK = 26
const TAP = 230
/** A tap is a whole jump: the button counts as held for as long as he is on the way up. */
const RISE = 380

/**
 * Keys, and one thumb.
 *
 * The thumb does everything from anywhere on the glass: slide it and he goes
 * with it, flick up or tap to jump, keep it down to glide, flick down to
 * duck. A flick starts counting again from where it ended, so jump-and-flap is
 * two flicks without letting go.
 */
export function giveHands(element: HTMLElement, desk: Desk): () => void {
  const { hands } = desk
  const down = new Set<string>()
  let rising = 0
  const steer = () => {
    const held = (keys: Set<string>) => [...keys].some((key) => down.has(key))
    hands.steer = (held(RIGHT) ? 1 : 0) - (held(LEFT) ? 1 : 0)
    hands.hold = held(JUMP) || thumb !== null || rising !== 0
  }

  const keyDown = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    const { screen, paused } = desk.read()
    if (screen !== 'run') return
    if ((event.code === 'Escape' || event.code === 'KeyP') && !event.repeat) {
      if (paused) desk.goOn()
      else desk.pause()
      return
    }
    if (paused || ![LEFT, RIGHT, JUMP, DUCK].some((keys) => keys.has(event.code))) return
    event.preventDefault()
    if (event.repeat) return
    down.add(event.code)
    if (JUMP.has(event.code)) hands.jump = true
    if (DUCK.has(event.code)) hands.duck = true
    steer()
  }
  const keyUp = (event: KeyboardEvent) => {
    down.delete(event.code)
    steer()
  }

  let thumb: { id: number; x: number; from: number; low: number; high: number; since: number; moved: boolean } | null = null
  const pointerDown = (event: PointerEvent) => {
    if (!desk.playing || event.button !== 0) return
    event.preventDefault()
    if (thumb) {
      // A second finger is a jump, for people who play with two.
      hands.jump = true
      return
    }
    element.setPointerCapture?.(event.pointerId)
    thumb = { id: event.pointerId, x: event.clientX, from: desk.across, low: event.clientY, high: event.clientY, since: event.timeStamp, moved: false }
    hands.hold = true
  }
  const pointerMove = (event: PointerEvent) => {
    if (thumb?.id !== event.pointerId) return
    const wide = Math.min(element.clientWidth, 620)
    const across = ((event.clientX - thumb.x) / wide) * ACROSS
    if (Math.abs(event.clientX - thumb.x) > 9) thumb.moved = true
    if (thumb.moved) {
      // Never pointing at somewhere he cannot be: the way back would do nothing for a while.
      const aim = thumb.from + across
      if (Math.abs(aim) > 7) thumb.from += Math.sign(aim) * 7 - aim
      hands.aim = Math.min(7, Math.max(-7, aim))
    }
    thumb.low = Math.max(thumb.low, event.clientY)
    thumb.high = Math.min(thumb.high, event.clientY)
    if (thumb.low - event.clientY > FLICK) {
      hands.jump = true
      thumb.moved = true
      thumb.low = thumb.high = event.clientY
    } else if (event.clientY - thumb.high > FLICK) {
      hands.duck = true
      thumb.moved = true
      thumb.low = thumb.high = event.clientY
    }
  }
  const pointerUp = (event: PointerEvent) => {
    if (thumb?.id !== event.pointerId) return
    if (event.type === 'pointerup' && !thumb.moved && event.timeStamp - thumb.since < TAP) hands.jump = true
    thumb = null
    hands.aim = null
    window.clearTimeout(rising)
    rising = window.setTimeout(() => {
      rising = 0
      steer()
    }, RISE)
    steer()
  }
  const drop = () => {
    down.clear()
    thumb = null
    hands.aim = null
    steer()
  }
  const menu = (event: Event) => event.preventDefault()

  window.addEventListener('keydown', keyDown)
  window.addEventListener('keyup', keyUp)
  window.addEventListener('blur', drop)
  element.addEventListener('pointerdown', pointerDown)
  element.addEventListener('pointermove', pointerMove)
  element.addEventListener('pointerup', pointerUp)
  element.addEventListener('pointercancel', pointerUp)
  element.addEventListener('contextmenu', menu)
  return () => {
    window.clearTimeout(rising)
    window.removeEventListener('keydown', keyDown)
    window.removeEventListener('keyup', keyUp)
    window.removeEventListener('blur', drop)
    element.removeEventListener('pointerdown', pointerDown)
    element.removeEventListener('pointermove', pointerMove)
    element.removeEventListener('pointerup', pointerUp)
    element.removeEventListener('pointercancel', pointerUp)
    element.removeEventListener('contextmenu', menu)
  }
}
