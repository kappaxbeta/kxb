/**
 * The past, the present and the future of a document, as plain data.
 *
 * Apart from the hook that holds it, so the rules - what joins the step before,
 * what a new change does to the future, how far back it goes - can be tested
 * without a component around them.
 */
export interface Stacks<T> {
  past: T[]
  present: T
  future: T[]
  /** When the present was last changed, so the next change can join it. */
  at: number
}

/** How many steps back there are. Each is a whole document, and a shot is small. */
export const DEPTH = 100

/**
 * Changes this close together are one step.
 *
 * A slider dragged across is fifty changes and one thing somebody did, and an
 * undo that walked it back a pixel at a time would be an undo nobody uses.
 */
export const TOGETHER_MS = 700

export const begin = <T,>(present: T): Stacks<T> => ({ past: [], present, future: [], at: 0 })

/** Somebody changed something. Whatever had been undone is gone. */
export function changed<T>(now: Stacks<T>, value: T, at: number): Stacks<T> {
  if (Object.is(value, now.present)) return now
  // Joined to the step before: the same gesture, still going.
  if (at - now.at < TOGETHER_MS && now.past.length > 0) {
    return { ...now, present: value, future: [], at }
  }
  return { past: [...now.past, now.present].slice(-DEPTH), present: value, future: [], at }
}

export function undone<T>(now: Stacks<T>): Stacks<T> {
  if (now.past.length === 0) return now
  return {
    past: now.past.slice(0, -1),
    present: now.past[now.past.length - 1]!,
    future: [now.present, ...now.future],
    at: 0,
  }
}

export function redone<T>(now: Stacks<T>): Stacks<T> {
  if (now.future.length === 0) return now
  return {
    past: [...now.past, now.present],
    present: now.future[0]!,
    future: now.future.slice(1),
    at: 0,
  }
}
