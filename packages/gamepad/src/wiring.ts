import { BUTTONS, type Button } from './buttons'

/**
 * Which wire of a joystick is which button.
 *
 * A browser knows most gamepads and says `mapping: 'standard'`. An arcade
 * cabinet's joystick it does not know: it reports numbers, in whatever order
 * somebody soldered them. This is that order, written down once for the whole
 * site, so that no game has to hear about it.
 */
export interface Wiring {
  /** What an operator calls it. */
  name: string
  /** Part of what the browser calls it. Empty is every joystick no browser knows and no other map names. */
  match: string
  /** The number of each button that is there. */
  buttons: Partial<Record<Button, number>>
  /** Which axis is left and right, which is up and down, and whether either is the wrong way round. */
  stick: { x: number; y: number; flipX: boolean; flipY: boolean }
}

export const MAX_WIRINGS = 40
/** More than any browser reports. */
const MOST = 63

const wire = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= MOST

/** Null for anything that is not one. */
export function readWiring(raw: unknown): Wiring | null {
  if (!raw || typeof raw !== 'object') return null
  const { name, match, buttons, stick } = raw as Record<string, unknown>
  if (typeof name !== 'string' || !name.trim() || name.length > 60) return null
  if (typeof match !== 'string' || match.length > 120) return null
  if (!buttons || typeof buttons !== 'object' || !stick || typeof stick !== 'object') return null
  const { x, y, flipX, flipY } = stick as Record<string, unknown>
  if (!wire(x) || !wire(y) || x === y) return null
  const wires = Object.entries(buttons).filter((one): one is [Button, number] => BUTTONS.includes(one[0] as Button) && wire(one[1]))
  return {
    name: name.trim(),
    match: match.trim(),
    buttons: Object.fromEntries(wires),
    stick: { x, y, flipX: flipX === true, flipY: flipY === true },
  }
}

/** The order most joysticks come in, and what one gets with no map: the first two axes and the first twelve buttons. */
export const PLAIN: Wiring = {
  name: 'Any joystick',
  match: '',
  buttons: Object.fromEntries(BUTTONS.slice(0, 12).map((button, at) => [button, at])),
  stick: { x: 0, y: 1, flipX: false, flipY: false },
}

/**
 * The map for this device, if there is one.
 *
 * One that names it wins, even over a browser that thinks it knows: somebody
 * wrote it down because the browser had it wrong. The longest name first, so
 * "Dragon Rise twin" is not taken by "Dragon Rise".
 */
export function wiringFor(pad: { id?: string; mapping: string }, maps: readonly Wiring[]): Wiring | null {
  const id = (pad.id ?? '').toLowerCase()
  const named = maps
    .filter((one) => one.match && id.includes(one.match.toLowerCase()))
    .sort((a, b) => b.match.length - a.match.length)[0]
  if (named) return named
  return pad.mapping === 'standard' ? null : (maps.find((one) => !one.match) ?? null)
}

let wirings: readonly Wiring[] = []
/** Null while whoever is playing holds something nobody has written down. */
let held: Wiring | null = null

/** What the platform has written down. Whoever draws has to be told as well: `driver.changed()`. */
export const setWirings = (next: readonly Wiring[]): void => void (wirings = next)
export const wiringOf = (pad: { id?: string; mapping: string }): Wiring | null => wiringFor(pad, wirings)
export const holding = (wiring: Wiring | null): void => void (held = wiring)
/** The number the joystick in hand has for this button, for printing it. */
export const wireOf = (button: Button): number => held?.buttons[button] ?? BUTTONS.indexOf(button)
