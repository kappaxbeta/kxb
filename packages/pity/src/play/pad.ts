import type { Action } from '../rules/game'

/**
 * Fingers, turned into moves - the same buffer for a keyboard and for thumbs.
 *
 * Two kinds of press. Turning, dropping and holding happen once however long the
 * key stays down. Left, right and down *repeat*, and on this clock rather than
 * the operating system's: its repeat rate is a setting meant for typing, and
 * some players have turned it off.
 */

/** A pause before sideways starts running, then how fast it runs. */
const WAIT_MS = 160
const REPEAT_MS = 35

export type Held = 'left' | 'right' | 'down'
export type Press = Exclude<Action, 'left' | 'right'>

export interface Pad {
  press(action: Press): void
  hold(key: Held, down: boolean): void
  /** Everything up. For a pause, or a window that lost the keyboard mid-press. */
  release(): void
  /** What happened over the last `ms`, in order, and whether down is held. */
  take(ms: number): { actions: Action[]; soft: boolean }
}

export function createPad(): Pad {
  const down = { left: false, right: false, down: false }
  let queued: Action[] = []
  let side: 'left' | 'right' | null = null
  let wait = 0

  const face = (to: 'left' | 'right' | null) => {
    side = to
    wait = WAIT_MS
    if (to) queued.push(to)
  }

  return {
    press: (action) => void queued.push(action),

    hold(key, on) {
      if (down[key] === on) return
      down[key] = on
      if (key === 'down') return
      // The last one pressed wins, and letting it go falls back to the other.
      const other = key === 'left' ? 'right' : 'left'
      if (on) face(key)
      else if (side === key) face(down[other] ? other : null)
    },

    release() {
      down.left = down.right = down.down = false
      side = null
      queued = []
    },

    take(ms) {
      const actions = queued
      queued = []
      if (side) {
        wait -= ms
        while (wait <= 0) {
          actions.push(side)
          wait += REPEAT_MS
        }
      }
      return { actions, soft: down.down }
    },
  }
}
