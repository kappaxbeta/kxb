import type { Button, PadState } from './buttons'

/**
 * What one game does with a pad: everything the driver needs to play it, and
 * everything the controls panel needs to explain it.
 */
export type Action = {
  /** What it does, in the player's words. */
  says: string
  /** The button it starts out on. */
  on: Button
  /** The key it stands for: a `KeyboardEvent.code` the game already answers to. */
  key?: string
  /** For what no key does. Called when it goes down, and when it comes up again. */
  does?: (down: boolean) => void
  /** What it is remembered by when the player moves it. The key, unless it has none. */
  id?: string
  /** Stops the game. The controls panel presses it on its way up. */
  stops?: true
  /** Presses whatever the cursor is on. See `Pointing`. With `does` as well, that hears it let go. */
  points?: true
}

/** Four keys: up, down, left, right. */
export type Four = readonly [string, string, string, string]
export const ARROWS: Four = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
export const LETTERS: Four = ['KeyW', 'KeyS', 'KeyA', 'KeyD']

export type Keys = 'arrows' | 'letters' | Four
/** Which four that is. */
export const fourOf = (keys: Keys): Four => (keys === 'arrows' ? ARROWS : keys === 'letters' ? LETTERS : keys)

type Stick = {
  says: string
  /** The keys it holds down. Two at once on a diagonal, unless `ways` is 4. A way with nothing to do is ''. */
  keys?: Keys
  ways?: 4 | 8
  /** Takes the push itself, every frame while there is one and once more when it is over. */
  takes?: (x: number, y: number, dt: number) => void
  /** The keys instead, on a joystick: it knows only all the way and not at all, for a game where halfway matters. */
  whole?: Keys
}
export type Sticks = { move?: Stick; look?: Stick }

/** A cursor, for a game that is pointed at rather than steered. In client pixels. */
export type Pointing = {
  over: HTMLElement
  moved?: (x: number, y: number) => void
  /** Pressed on the picture, and by which action. Pressed on a button, it presses the button. */
  pressed: (x: number, y: number, action: Action) => void
  /** Which stick moves it. The first, absent. */
  by?: 'move' | 'look'
}

export type Sheet = {
  /** What the player's own buttons are kept under. One name for one game, everywhere it is mounted. */
  game: string
  title: string
  actions: readonly Action[]
  sticks?: Sticks
  /** The four little arrows walk too, whatever the stick does. Off where they have work of their own. */
  arrows?: Keys | false
  /** Whether hands are on the game. If not they are on its menus. Absent, it is all menus. */
  playing?: () => boolean
  /** Only while playing, and only if it answers something. */
  pointing?: () => Pointing | null
  /** Where the first button is looked for. The whole page, absent. */
  within?: () => HTMLElement | null
  /** Every frame it is being played, after the buttons. */
  frame?: (pad: PadState, dt: number) => void
}

export const idOf = (action: Action): string => action.id ?? action.key ?? action.says
