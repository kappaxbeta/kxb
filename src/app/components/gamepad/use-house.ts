import { useEffect } from 'react'
import { driver, movedOf, setHouse, setWirings } from '@kxb/gamepad'
import { readWiring } from '@kxb/gamepad/wiring'

let asked = false

/** Fetches what the platform has set, once for a page and only when it has a game on it. */
export function useHouse(wanted: boolean): void {
  useEffect(() => {
    if (!wanted || asked) return
    asked = true
    fetch('/api/gamepad')
      .then((answer) => (answer.ok ? answer.json() : Promise.reject(new Error(String(answer.status)))))
      .then((said: { general?: unknown; games?: Record<string, unknown>; wirings?: unknown[] }) => {
        setHouse({ general: movedOf(said.general), games: Object.fromEntries(Object.entries(said.games ?? {}).map(([game, moved]) => [game, movedOf(moved)])) })
        setWirings((said.wirings ?? []).map(readWiring).filter((one) => one !== null))
        driver.changed()
      })
      .catch(() => {
        // The game's own buttons do, and the next game asks again.
        asked = false
      })
  }, [wanted])
}
