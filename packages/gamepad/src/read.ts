import { AT_REST, BUTTONS, type Button, type Kind, type PadState, type Way } from './buttons'
import { holding, wiringOf } from './wiring'

/**
 * What is plugged in, as one pad.
 *
 * Browsers know the layout of most gamepads and say so with `mapping:
 * 'standard'`. A joystick, and many an old pad, comes with no mapping at all:
 * numbered buttons and some axes, one of which may be a throttle that rests at
 * the end of its travel. So there an axis counts only once it has been seen in
 * the middle, and only the first two are believed to be a stick.
 *
 * Unless somebody has written down how it is wired: see ./wiring.
 */
export type RawPad = Pick<Gamepad, 'id' | 'index' | 'mapping' | 'connected' | 'axes'> & { buttons: readonly { pressed: boolean; value: number }[] }

const DEAD = 0.16
const TRIGGER = 0.35
const MIDDLE = 0.2
/** Where Chrome puts the little hat on top of a joystick, and what it says for each of its eight ways. */
const HAT = 9
const HAT_WAYS: readonly (readonly Button[])[] = [['up'], ['up', 'right'], ['right'], ['down', 'right'], ['down'], ['down', 'left'], ['left'], ['up', 'left']]

/** Which axes have been seen at rest, by pad. */
export type Seen = Map<string, Set<number>>

export const kindOf = (pad: Pick<RawPad, 'id' | 'mapping'>): Kind => {
  if (/054c|playstation|dualshock|dualsense/i.test(pad.id)) return 'playstation'
  if (/057e|nintendo|joy-con|pro controller/i.test(pad.id)) return 'nintendo'
  return pad.mapping === 'standard' ? 'xbox' : 'joystick'
}

/** Round rather than square, and starting from nothing at the edge of the dead zone. */
export function stickOf(x: number, y: number): Way {
  const far = Math.hypot(x, y)
  if (!(far > DEAD)) return { x: 0, y: 0 }
  const push = Math.min(1, (far - DEAD) / (1 - DEAD - 0.05))
  return { x: (x / far) * push, y: (y / far) * push }
}

export function hatOf(value: number | undefined): readonly Button[] {
  if (value === undefined) return []
  const step = ((value + 1) * 7) / 2
  const near = Math.round(step)
  // At rest it says something that is none of the eight, and before its first word it says nought, which is not either.
  return Math.abs(step - near) < 0.2 ? (HAT_WAYS[near] ?? []) : []
}

function readOne(pad: RawPad, seen: Seen): PadState {
  const wiring = wiringOf(pad)
  const standard = pad.mapping === 'standard' && !wiring
  const { x, y, flipX, flipY } = wiring?.stick ?? { x: 0, y: 1, flipX: false, flipY: false }
  const key = `${pad.index} ${pad.id}`
  const rested = seen.get(key) ?? new Set<number>()
  seen.set(key, rested)
  const axis = (at: number): number => {
    const value = pad.axes[at] ?? 0
    if (standard) return value
    if (Math.abs(value) < MIDDLE) rested.add(at)
    return rested.has(at) ? value : 0
  }
  const down = new Set<Button>()
  BUTTONS.forEach((button, at) => {
    const wire = wiring ? wiring.buttons[button] : at
    const one = wire === undefined ? undefined : pad.buttons[wire]
    if (one && (one.pressed || one.value > TRIGGER)) down.add(button)
  })
  if (!standard) for (const way of hatOf(pad.axes[HAT])) down.add(way)
  return {
    move: stickOf(axis(x) * (flipX ? -1 : 1), axis(y) * (flipY ? -1 : 1)),
    look: standard ? stickOf(axis(2), axis(3)) : { x: 0, y: 0 },
    down,
    single: !standard || pad.axes.length < 4,
    kind: kindOf(pad),
  }
}

const further = (a: Way, b: Way): Way => (Math.hypot(b.x, b.y) > Math.hypot(a.x, a.y) ? b : a)
const idle = (pad: PadState): boolean => pad.down.size === 0 && !pad.move.x && !pad.move.y && !pad.look.x && !pad.look.y

/** Null with nothing plugged in. Several at once are one pad: nobody here shares a screen. */
export function readPads(pads: readonly (RawPad | null)[], seen: Seen): PadState | null {
  // A headset's controllers are the headset's business.
  const here = pads.filter((pad): pad is RawPad => pad !== null && pad.connected && pad.mapping !== ('xr-standard' as GamepadMappingType))
  if (here.length === 0) return null
  const states = here.map((pad) => readOne(pad, seen))
  // Whichever is in somebody's hands decides what the buttons are called.
  const at = Math.max(0, states.findIndex((one) => !idle(one)))
  const lead = states[at]
  holding(wiringOf(here[at]))
  return states.reduce<PadState>(
    (all, one) => ({ ...all, move: further(all.move, one.move), look: further(all.look, one.look), down: new Set([...all.down, ...one.down]) }),
    { ...AT_REST, single: lead.single, kind: lead.kind },
  )
}
