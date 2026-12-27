import { useMemo } from 'react'
import { bindingsOf, idOf, nameOf, usePad, useShowing, type Sheet } from '@kxb/gamepad'

/** What to print for a pad: its own word for the button an action is on. */
export type PadCaps = { stick: string; look: string | null; of: (id: string) => string | null }

/**
 * Gives a level or a sketch the pad, and says what is on its buttons.
 *
 * Null until one is plugged in and touched, which is also the right moment to
 * start naming buttons on the screen: a browser keeps a pad secret until then.
 */
export function usePadSheet(sheet: Sheet): PadCaps | null {
  usePad(sheet)
  const { plugged, kind, moved } = useShowing()
  return useMemo(() => {
    // `moved` goes on with every button the player, or the platform, puts elsewhere.
    if (!plugged || moved < 0) return null
    const at = new Map([...bindingsOf(sheet)].map(([action, button]) => [idOf(action), button]))
    const single = kind === 'joystick'
    return {
      stick: single ? 'Stick' : 'LS',
      look: single ? null : 'RS',
      of: (id) => {
        const button = at.get(id)
        return button ? nameOf(button, kind) : null
      },
    }
  }, [sheet, plugged, kind, moved])
}
