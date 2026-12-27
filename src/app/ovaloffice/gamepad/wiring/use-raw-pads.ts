import { useEffect, useState } from 'react'

/** A device as the browser reports it, by number, before any map has had a say. */
export interface RawPad {
  id: string
  /** The browser knows what this one is, and it needs no map. */
  known: boolean
  down: readonly number[]
  axes: readonly number[]
}

const read = (): RawPad[] =>
  [...(navigator.getGamepads?.() ?? [])]
    .filter((pad) => pad !== null)
    .map((pad) => ({
      id: pad.id,
      known: pad.mapping === 'standard',
      down: pad.buttons.flatMap((button, at) => (button.pressed || button.value > 0.35 ? [at] : [])),
      // To a tenth, so a stick that trembles does not draw the page again sixty times a second.
      axes: pad.axes.map((value) => Math.round(value * 10) / 10),
    }))

/** Everything plugged in, as it is right now. */
export function useRawPads(): readonly RawPad[] {
  const [pads, setPads] = useState<readonly RawPad[]>([])
  useEffect(() => {
    let last = '[]'
    let frame = requestAnimationFrame(function poll() {
      const now = read()
      const said = JSON.stringify(now)
      if (said !== last) {
        last = said
        setPads(now)
      }
      frame = requestAnimationFrame(poll)
    })
    return () => cancelAnimationFrame(frame)
  }, [])
  return pads
}
