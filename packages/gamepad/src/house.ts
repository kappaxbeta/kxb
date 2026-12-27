import { BUTTONS, type Button } from './buttons'
import { idOf, type Action, type Sheet } from './sheet'

/**
 * Where a button starts out, before the player has a say.
 *
 * The game's own sheet says first. Over it go three things, and whoever is more
 * particular has the last word: the platform's idea of a pad, for every game;
 * what the game's document asks for; and what the platform has set for that one
 * game. What the player moves (./bindings) goes over all of it.
 */

/** Buttons by what they are for: an action, or in the general map the button a game asked for. */
export type Moved = Readonly<Record<string, Button>>
/** What the platform has set. `general` turns one button into another; `games` moves the actions of one game. */
export type House = { general: Moved; games: Readonly<Record<string, Moved>> }

/** Opens the panel, everywhere, and so is nobody's to move onto. */
export const PANEL_BUTTON: Button = 'back'

/** Only what is really a button. It comes out of storage, a document or a database. */
export function movedOf(raw: unknown): Moved {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  return Object.fromEntries(Object.entries(raw).filter(([, button]) => BUTTONS.includes(button) && button !== PANEL_BUTTON))
}

/** Every button as something that can be moved, for the general map. */
export const GENERAL: readonly Action[] = BUTTONS.filter((button) => button !== PANEL_BUTTON).map((button) => ({ says: button, on: button, id: button }))

/** One layer over another. Two things never share a button: what was there goes where the new one came from. */
export function over(at: ReadonlyMap<string, Button>, moved: Moved): Map<string, Button> {
  const next = new Map(at)
  for (const [id, button] of Object.entries(moved)) {
    const from = next.get(id)
    if (from === undefined || from === button) continue
    for (const [other, on] of next) if (on === button) next.set(other, from)
    next.set(id, button)
  }
  return next
}

let house: House = { general: {}, games: {} }
let carried: { game: string; moved: Moved } | null = null
let turn = 0

/** What the platform has set. Whoever draws has to be told as well: `driver.changed()`. */
export function setHouse(next: House): void {
  house = next
  turn += 1
}

/** What the document being played asks for, until the returned function is called. */
export function carry(game: string, moved: Moved): () => void {
  const mine = { game, moved }
  carried = mine
  turn += 1
  return () => {
    if (carried !== mine) return
    carried = null
    turn += 1
  }
}

/** Moves on whenever an answer from `startsOn` might be another. */
export const houseTurn = (): number => turn

/** Where each action is until the player moves it, by its id. */
export function startsOn({ game, actions }: Pick<Sheet, 'game' | 'actions'>, by: House = house, asked: Moved = carried?.game === game ? carried.moved : {}): Map<string, Button> {
  const general = over(new Map(GENERAL.map((one) => [idOf(one), one.on])), by.general)
  const own = new Map(actions.map((action) => [idOf(action), general.get(action.on) ?? action.on]))
  return over(over(own, asked), by.games[game] ?? {})
}
