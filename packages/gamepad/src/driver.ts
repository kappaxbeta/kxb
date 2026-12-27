import { AT_REST, type Button, type Kind, type PadState } from './buttons'
import { bindingsOf } from './bindings'
import { Cursor } from './cursor'
import { codesOf, HeldKeys, tap, waysOf } from './keys'
import { PANEL_BUTTON } from './house'
import { readPads, type Seen } from './read'
import { Steps } from './repeat'
import { Ring } from './ring'
import type { Action, Pointing, Sheet } from './sheet'

/**
 * One loop for every game on the page, and only while something is plugged in.
 *
 * A game hands over a sheet and gets the pad; if two have, the last one does.
 * What the pad does is decided once a frame, by where the hands are: on the
 * game, on its menus, or on the controls panel that is drawn over both.
 */
type Mode = 'play' | 'menu' | 'panel'

/** What anything that draws needs to know. Replaced, never changed. */
export type Showing = {
  sheet: Sheet | null
  plugged: boolean
  kind: Kind
  /** The controls panel is up. */
  open: boolean
  /** Moves on whenever a button does. */
  moved: number
  /** What is pressed right now, while the panel is up to show it. */
  down: ReadonlySet<Button>
}

const NONE: ReadonlySet<Button> = new Set()
const NOTHING: Showing = { sheet: null, plugged: false, kind: 'xbox', open: false, moved: 0, down: NONE }
/** Every direction of the pad: never an action in a menu. */
const WAYS: readonly Button[] = ['up', 'down', 'left', 'right']
/**
 * Holds the game still and goes to the buttons on its screen: the sound, the
 * map, the scorecard. A game that has its own use for it, a pause, keeps it.
 */
export const ASIDE_BUTTON: Button = 'start'

class Driver {
  private showing = NOTHING
  private listeners = new Set<() => void>()
  private sheets: Sheet[] = []
  private seen: Seen = new Map()
  private frame = 0
  private then = 0
  private mode: Mode | null = null
  private was: ReadonlySet<Button> = new Set()
  /** Down since before the screen changed. It pressed something there, and does not press something here. */
  private spent = new Set<Button>()
  private keys = new HeldKeys()
  private ring = new Ring()
  private cursor = new Cursor()
  private steps = new Steps()
  /** When the screen last changed. Whoever was hammering a button a moment ago has not read the new one yet. */
  private since = 0
  private walking: Set<Button> = new Set()
  private glancing: Set<Button> = new Set()
  private pushing = { move: false, look: false }
  private doing = new Set<Action>()
  /** The pad was the last thing touched. A mouse has its own way of showing where it is. */
  private using = false
  /** Hands are off the game and on the buttons around it. */
  private aside = false
  private panel: HTMLElement | null = null
  private waiting: ((button: Button | null) => void) | null = null

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
  read = (): Showing => this.showing
  blank = (): Showing => NOTHING
  /** Whether the player is busy with something other than the game. */
  get resting(): boolean {
    return this.showing.open || this.aside
  }

  private show(change: Partial<Showing>): void {
    this.showing = { ...this.showing, ...change }
    for (const listener of this.listeners) listener()
  }

  take(sheet: Sheet): () => void {
    if (this.sheets.length === 0) this.listen(true)
    this.sheets.push(sheet)
    this.settle()
    this.start()
    return () => {
      this.sheets = this.sheets.filter((one) => one !== sheet)
      this.settle()
      if (this.sheets.length > 0) return
      this.listen(false)
      this.stop()
      this.cursor.forget()
    }
  }

  /** Whoever is on top has the pad. Whoever had it lets go of everything first. */
  private settle(): void {
    const sheet = this.sheets.at(-1) ?? null
    if (sheet === this.showing.sheet) return
    this.letGo()
    this.aside = false
    if (this.showing.open) this.close()
    this.show({ sheet })
  }

  open = (): void => {
    const { sheet } = this.showing
    if (!sheet || this.showing.open) return
    // A game that can stop, stops. Nobody reads a list of buttons while being shot at.
    const stops = sheet.actions.find((action) => action.stops)
    if (sheet.playing?.()) {
      if (stops?.key) tap(stops.key)
      else stops?.does?.(true)
    }
    this.show({ open: true })
  }
  close = (): void => {
    this.capture(null)
    this.panel = null
    this.show({ open: false, down: NONE })
  }
  /** Where the panel is on the page, so that the ring stays in it. */
  hold = (panel: HTMLElement | null): void => void (this.panel = panel)

  /** The next button pressed goes here, and nowhere else. Null for the panel's own button, which is a no. */
  capture = (heard: ((button: Button | null) => void) | null): void => {
    this.waiting = heard
    for (const button of this.was) this.spent.add(button)
  }
  changed = (): void => this.show({ moved: this.showing.moved + 1 })

  private listen(on: boolean): void {
    const change = on ? window.addEventListener : window.removeEventListener
    change('gamepadconnected', this.start)
    change('blur', this.letGo)
    for (const type of ['pointermove', 'pointerdown', 'keydown'] as const) change(type, this.otherHands, { capture: true })
  }
  private otherHands = (event: Event): void => {
    // Our own presses are not anybody's hands.
    if (!event.isTrusted || !this.using) return
    this.using = false
    this.aside = false
    this.ring.drop()
    this.cursor.hide()
  }

  private start = (): void => {
    if (this.frame || this.sheets.length === 0 || typeof navigator.getGamepads !== 'function') return
    this.then = performance.now()
    this.frame = window.requestAnimationFrame(this.step)
  }
  private stop(): void {
    window.cancelAnimationFrame(this.frame)
    this.frame = 0
    this.letGo()
    if (this.showing.plugged) this.show({ plugged: false })
  }

  private step = (now: number): void => {
    this.frame = 0
    const raw = readPads(navigator.getGamepads(), this.seen)
    const { sheet } = this.showing
    // Nothing plugged in: no loop. The browser says when there is.
    if (!raw || !sheet) return this.stop()
    this.frame = window.requestAnimationFrame(this.step)
    if (!this.showing.plugged || this.showing.kind !== raw.kind) this.show({ plugged: true, kind: raw.kind })
    const dt = Math.min(0.1, Math.max(0, (now - this.then) / 1000))
    this.then = now
    const pad = document.hasFocus() ? raw : { ...AT_REST, single: raw.single, kind: raw.kind }

    const playing = sheet.playing?.() ?? false
    this.aside &&= playing
    const mode: Mode = this.showing.open ? 'panel' : playing && !this.aside ? 'play' : 'menu'
    if (mode !== this.mode) {
      this.letGo()
      this.mode = mode
      this.since = now
      for (const button of this.was) this.spent.add(button)
    }
    for (const button of this.spent) if (!pad.down.has(button)) this.spent.delete(button)
    const down = new Set([...pad.down].filter((button) => !this.spent.has(button)))
    const fresh = [...down].filter((button) => !this.was.has(button))
    if (this.showing.open && (pad.down.size !== this.was.size || fresh.length > 0)) this.show({ down: pad.down })
    this.was = pad.down
    if (fresh.length > 0 || pad.move.x || pad.move.y || pad.look.x || pad.look.y) this.using = true

    if (this.waiting) {
      if (fresh.length === 0) return
      const heard = this.waiting
      this.capture(null)
      return heard(fresh[0] === PANEL_BUTTON ? null : fresh[0])
    }
    if (fresh.includes(PANEL_BUTTON)) return this.showing.open ? this.close() : this.open()
    if (playing && mode !== 'panel' && fresh.includes(this.aside ? 'b' : ASIDE_BUTTON) && this.asideFree(sheet)) {
      this.aside = !this.aside
      return
    }
    if (mode === 'play') this.play(sheet, { ...pad, down }, fresh, now, dt)
    else this.browse(sheet, mode, { ...pad, down }, fresh, now, dt)
  }

  private play(sheet: Sheet, pad: PadState, fresh: readonly Button[], now: number, dt: number): void {
    const at = bindingsOf(sheet)
    const { move, look } = sheet.sticks ?? {}
    const pointing = sheet.pointing?.() ?? null
    this.walking = waysOf(pad.move, this.walking, move?.ways)
    this.glancing = waysOf(pad.look, this.glancing, look?.ways)
    const wanted = new Set<string>()
    const whole = pad.single ? move?.whole : undefined
    const moving = whole ?? move?.keys
    if (moving) for (const code of codesOf(this.walking, moving)) wanted.add(code)
    if (look?.keys) for (const code of codesOf(this.glancing, look.keys)) wanted.add(code)
    const claimed = new Set(at.values())
    const arrows = sheet.arrows ?? move?.keys ?? 'arrows'
    if (arrows) for (const code of codesOf(WAYS.filter((way) => pad.down.has(way) && !claimed.has(way)), arrows)) wanted.add(code)
    this.act(at, pad, fresh, wanted, pointing)
    this.keys.hold(wanted, now)
    if (!whole) this.push('move', move?.takes, pad.move, dt)
    this.push('look', look?.takes, pad.look, dt)
    if (pointing && this.using) this.cursor.move(pointing, pointing.by === 'look' ? pad.look : pad.move, dt)
    else this.cursor.hide()
    sheet.frame?.(pad, dt)
  }

  private asideFree = (sheet: Sheet): boolean => ![...bindingsOf(sheet).values()].includes(ASIDE_BUTTON)

  private act(at: ReadonlyMap<Action, Button | null>, pad: PadState, fresh: readonly Button[], wanted: Set<string>, pointing: Pointing | null): void {
    for (const [action, button] of at) {
      const held = button !== null && pad.down.has(button)
      if (held && action.key) wanted.add(action.key)
      if (action.points && pointing && button && fresh.includes(button)) this.cursor.press(pointing, action)
      if (!action.does || held === this.doing.has(action)) continue
      if (held) this.doing.add(action)
      else this.doing.delete(action)
      action.does(held)
    }
  }

  private push(which: 'move' | 'look', takes: ((x: number, y: number, dt: number) => void) | undefined, way: PadState['move'], dt: number): void {
    const on = way.x !== 0 || way.y !== 0
    if (takes && (on || this.pushing[which])) takes(way.x, way.y, dt)
    this.pushing[which] = on
  }

  private browse(sheet: Sheet, mode: Mode, pad: PadState, fresh: readonly Button[], now: number, dt: number): void {
    this.cursor.hide()
    const within = mode === 'panel' ? this.panel : (sheet.within?.() ?? null)
    // Only what goes on being a menu can be worked by its own buttons as well.
    if (mode === 'menu' && !sheet.playing) {
      const at = new Map([...bindingsOf(sheet)].filter(([, button]) => button !== null && button !== 'a' && button !== 'b' && !WAYS.includes(button)))
      const wanted = new Set<string>()
      this.act(at, pad, fresh, wanted, null)
      this.keys.hold(wanted, now)
    }
    if (!this.using) return
    const had = this.ring.element !== null
    this.ring.keep(within, now)
    this.walking = waysOf(pad.move, this.walking, 4)
    const way = this.steps.take(new Set([...WAYS.filter((one) => pad.down.has(one)), ...this.walking]), now)
    // The first push only shows where the ring is.
    if (way && (had || !this.ring.element)) this.ring.move(way, mode === 'panel' ? within : null)
    if (pad.look.y) scroller(this.ring.element)?.scrollBy(0, pad.look.y * 900 * dt)
    if (now - this.since < 250) return
    if (fresh.includes('start') || (fresh.includes('a') && had)) return this.ring.press()
    if (!fresh.includes('b')) return
    if (mode === 'panel') this.close()
    else tap('Escape')
  }

  private letGo = (): void => {
    this.keys.release()
    for (const action of this.doing) action.does?.(false)
    this.doing.clear()
    const { move, look } = this.showing.sheet?.sticks ?? {}
    if (this.pushing.move) move?.takes?.(0, 0, 0)
    if (this.pushing.look) look?.takes?.(0, 0, 0)
    this.pushing = { move: false, look: false }
    this.walking = new Set()
    this.glancing = new Set()
    this.ring.drop()
    this.cursor.hide()
    this.mode = null
  }
}

/** The nearest thing round the ring that has more to show. */
function scroller(from: Element | null): Element | null {
  for (let one = from?.parentElement ?? null; one; one = one.parentElement) {
    if (one.scrollHeight > one.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(one).overflowY)) return one
  }
  return null
}

export const driver = new Driver()
/**
 * Whether the player is reading the controls, or off among the buttons.
 * A game with a clock of its own and no pause asks this once a frame and stands still.
 */
export const resting = (): boolean => driver.resting
/** Gives a game the pad until the returned function is called. */
export const takePad = (sheet: Sheet): (() => void) => driver.take(sheet)
