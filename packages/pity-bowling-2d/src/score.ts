/**
 * Ten-pin scoring, from nothing but the list of rolls.
 *
 * The game keeps one array - how many pins each ball knocked down, in order -
 * and everything else here is read back out of it: where the frames break,
 * what each box shows, the running total, and whose turn it is to do what
 * next. Nothing is stored twice, so the scoreboard and the pinsetter can never
 * disagree about which frame it is.
 */

export const FRAMES = 10

/** The rolls of each frame that has started, the tenth holding up to three. */
export function frameRolls(rolls: readonly number[]): number[][] {
  const frames: number[][] = []
  let i = 0
  for (let f = 0; f < FRAMES && i < rolls.length; f++) {
    if (f === FRAMES - 1) {
      frames.push(rolls.slice(i, i + 3))
      break
    }
    if (rolls[i] === 10) {
      frames.push([10])
      i += 1
    } else {
      frames.push(rolls.slice(i, i + 2))
      i += 2
    }
  }
  return frames
}

/**
 * The running total after each frame, or null where it cannot be known yet.
 *
 * A strike waits for two more balls and a spare for one, so a total stays
 * blank until its bonus has been rolled - and everything after a blank is
 * blank too, because a running total with a hole in it is not a total.
 */
export function totals(rolls: readonly number[]): (number | null)[] {
  const out: (number | null)[] = []
  let i = 0
  let sum = 0
  let known = true
  for (let f = 0; f < FRAMES; f++) {
    const a = rolls[i]
    const b = rolls[i + 1]
    const c = rolls[i + 2]
    let add: number | undefined
    if (f === FRAMES - 1) {
      const needs = a === 10 || (a !== undefined && b !== undefined && a + b === 10) ? 3 : 2
      if (rolls.length - i >= needs) add = rolls.slice(i, i + needs).reduce((s, n) => s + n, 0)
    } else if (a === 10) {
      if (b !== undefined && c !== undefined) add = 10 + b + c
      i += 1
    } else {
      if (b !== undefined && a + b === 10) {
        if (c !== undefined) add = 10 + c
      } else if (b !== undefined) {
        add = a + b
      }
      i += 2
    }
    if (known && add !== undefined) {
      sum += add
      out.push(sum)
    } else {
      known = false
      out.push(null)
    }
  }
  return out
}

/** The score so far, counting only frames whose total is settled. */
export function settledScore(rolls: readonly number[]): number {
  const known = totals(rolls).filter((t): t is number => t !== null)
  return known.length ? known[known.length - 1] : 0
}

const digit = (n: number) => (n === 0 ? '-' : String(n))

/**
 * What the little boxes in a frame show.
 *
 * A strike in frames one to nine sits in the second box with the first left
 * empty, the way it is printed on every sheet. The tenth is three boxes and
 * reads each ball against whatever rack it was rolled at: a fresh rack shows
 * X for ten, a part rack shows / for clearing it.
 */
export function marks(frame: readonly number[], tenth: boolean): string[] {
  if (!tenth) {
    const [a, b] = frame
    if (a === 10) return ['', 'X']
    if (b === undefined) return [digit(a)]
    return [digit(a), a + b === 10 ? '/' : digit(b)]
  }
  const out: string[] = []
  let left = 10
  for (const n of frame) {
    if (left === 10) out.push(n === 10 ? 'X' : digit(n))
    else out.push(n === left ? '/' : digit(n))
    left -= n
    if (left === 0) left = 10
  }
  return out
}

export interface Progress {
  /** 0 to 9. */
  frame: number
  /** Which ball of the frame comes next: 0, 1, or 2 in the tenth. */
  ball: number
  /** Whether that ball is rolled at a full rack. */
  fresh: boolean
  over: boolean
}

/** Where the game stands: which ball is next, and at how many pins. */
export function progress(rolls: readonly number[]): Progress {
  let i = 0
  for (let f = 0; f < FRAMES - 1; f++) {
    if (i >= rolls.length) return { frame: f, ball: 0, fresh: true, over: false }
    if (rolls[i] === 10) {
      i += 1
      continue
    }
    if (i + 1 >= rolls.length) return { frame: f, ball: 1, fresh: false, over: false }
    i += 2
  }
  const t = rolls.slice(i)
  const last = FRAMES - 1
  if (t.length === 0) return { frame: last, ball: 0, fresh: true, over: false }
  if (t.length === 1) return { frame: last, ball: 1, fresh: t[0] === 10, over: false }
  if (t.length === 2) {
    if (t[0] === 10) return { frame: last, ball: 2, fresh: t[1] === 10, over: false }
    if (t[0] + t[1] === 10) return { frame: last, ball: 2, fresh: true, over: false }
  }
  return { frame: last, ball: t.length, fresh: true, over: true }
}
