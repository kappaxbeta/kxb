import { useEffect, useRef, useSyncExternalStore } from 'react'
import { driver, takePad, type Showing } from './driver'
import type { Sheet } from './sheet'

/**
 * The pad, for as long as this is on the page. The sheet has to be the same one
 * from render to render; `playing` is whether hands are on the game, and may
 * change with every one. Left out, the sheet knows, or it is all menus.
 */
export function usePad(sheet: Sheet | null, playing?: boolean): void {
  const now = useRef(playing)
  useEffect(() => {
    now.current = playing
  }, [playing])
  const told = playing !== undefined
  useEffect(() => {
    if (sheet) return takePad(told ? { ...sheet, playing: () => now.current === true } : sheet)
  }, [sheet, told])
}

/** Who has the pad, whether there is one, and whether its panel is up. */
export const useShowing = (): Showing => useSyncExternalStore(driver.subscribe, driver.read, driver.blank)
