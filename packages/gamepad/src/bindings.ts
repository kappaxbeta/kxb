import type { Button } from './buttons'
import { houseTurn, movedOf, startsOn, type Moved } from './house'
import { idOf, type Action, type Sheet } from './sheet'

/**
 * Where the player has put things.
 *
 * Only what differs is kept, by action, so a game can grow a button without
 * undoing anybody's work. Two things never share a button: moving one onto
 * another trades them. Where things are before that is ./house.
 */
const KEY = 'kxb.gamepad.'
const NONE: Moved = {}
const loaded = new Map<string, Moved>()

function load(game: string): Moved {
  const had = loaded.get(game)
  if (had) return had
  let moved = NONE
  try {
    moved = movedOf(JSON.parse(window.localStorage.getItem(KEY + game) ?? 'null'))
  } catch {
    // No storage, or something in it that is not ours. The buttons are where they started.
  }
  loaded.set(game, moved)
  return moved
}

function keep(game: string, moved: Moved): void {
  loaded.set(game, moved)
  try {
    if (Object.keys(moved).length === 0) window.localStorage.removeItem(KEY + game)
    else window.localStorage.setItem(KEY + game, JSON.stringify(moved))
  } catch {
    // It still holds for as long as the page does.
  }
}

type Starts = ReadonlyMap<string, Button>
const asWritten = (actions: readonly Action[]): Starts => new Map(actions.map((action) => [idOf(action), action.on]))

/** Every action with the button it is on now, or none if the player's own moves have pushed it off. */
export function settle(actions: readonly Action[], moved: Moved, starts: Starts = asWritten(actions)): Map<Action, Button | null> {
  const taken = new Set<Button>()
  const at = new Map<Action, Button | null>()
  for (const action of actions) {
    const button = moved[idOf(action)]
    if (!button || taken.has(button)) continue
    taken.add(button)
    at.set(action, button)
  }
  for (const action of actions) {
    if (at.has(action)) continue
    const start = starts.get(idOf(action)) ?? action.on
    const free = !taken.has(start)
    if (free) taken.add(start)
    at.set(action, free ? start : null)
  }
  return at
}

/** Asked for once a frame, and the same until somebody moves something. */
const settled = new WeakMap<Sheet, { turn: number; moved: Moved; at: Map<Action, Button | null> }>()
export function bindingsOf(sheet: Sheet): Map<Action, Button | null> {
  const moved = load(sheet.game)
  const had = settled.get(sheet)
  if (had && had.turn === houseTurn() && had.moved === moved) return had.at
  const at = settle(sheet.actions, moved, startsOn(sheet))
  settled.set(sheet, { turn: houseTurn(), moved, at })
  return at
}
export const binding = (sheet: Sheet, action: Action): Button | null => bindingsOf(sheet).get(action) ?? null

export function moveTo(actions: readonly Action[], moved: Moved, action: Action, button: Button, starts: Starts = asWritten(actions)): Moved {
  const now = settle(actions, moved, starts)
  const from = now.get(action) ?? null
  const next: Record<string, Button> = { ...moved, [idOf(action)]: button }
  for (const [other, on] of now) {
    if (other === action || on !== button) continue
    if (from) next[idOf(other)] = from
    else delete next[idOf(other)]
  }
  for (const one of actions) if (next[idOf(one)] === starts.get(idOf(one))) delete next[idOf(one)]
  return next
}

export function rebind(sheet: Sheet, action: Action, button: Button): void {
  keep(sheet.game, moveTo(sheet.actions, load(sheet.game), action, button, startsOn(sheet)))
}

export const forget = (sheet: Sheet): void => keep(sheet.game, NONE)
