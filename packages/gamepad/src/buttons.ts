/** The buttons of a standard gamepad, in the order the browser numbers them. */
export const BUTTONS = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'back', 'start', 'ls', 'rs', 'up', 'down', 'left', 'right'] as const
export type Button = (typeof BUTTONS)[number]

/** Whose names to print on them. */
export type Kind = 'xbox' | 'playstation' | 'nintendo' | 'joystick'

/** A push, -1 to 1 each way. Down is positive, as it is on a screen. */
export type Way = { x: number; y: number }

export type PadState = {
  move: Way
  look: Way
  down: ReadonlySet<Button>
  /** One stick and no second: whoever wants to look about has to do it with the first. */
  single: boolean
  kind: Kind
}

/** No push and no buttons. */
export const AT_REST: PadState = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, down: new Set(), single: false, kind: 'xbox' }
