import type { Held, Pad, Press } from './pad'

/** The keyboard, as a pad. `code` rather than `key`, so Z and Y stay put on QWERTZ. */

const HELD: Record<string, Held> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowDown: 'down',
  KeyS: 'down',
}

const PRESSED: Record<string, Press> = {
  ArrowUp: 'cw',
  KeyW: 'cw',
  KeyX: 'cw',
  KeyZ: 'ccw',
  Space: 'drop',
  KeyC: 'hold',
  ShiftLeft: 'hold',
}

/** A game opened inside a room has a chat beside it, and typing is not playing. */
const typing = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))

/**
 * Listen until the returned function is called.
 *
 * `playing` is asked per press, because the keys are only ours during a run:
 * taking Space on the title card would take it from the button that starts one.
 */
export function listen(pad: Pad, playing: () => boolean, pause: () => void): () => void {
  const down = (event: KeyboardEvent) => {
    if (typing(event.target) || event.metaKey || event.ctrlKey || event.altKey) return
    if (event.code === 'KeyP' && !event.repeat) return pause()
    if (!playing()) return

    const held = HELD[event.code]
    const pressed = PRESSED[event.code]
    if (!held && !pressed) return
    event.preventDefault()
    if (event.repeat) return
    if (held) pad.hold(held, true)
    else pad.press(pressed)
  }

  const up = (event: KeyboardEvent) => {
    const held = HELD[event.code]
    if (held) pad.hold(held, false)
  }

  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  return () => {
    window.removeEventListener('keydown', down)
    window.removeEventListener('keyup', up)
  }
}
