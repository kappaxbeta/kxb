/**
 * Ten-pin scoring, from nothing but the list of balls thrown.
 *
 * Everything the game needs to know about where it is - which frame, which
 * ball, whether the next one faces a full rack, whether it is over - falls out
 * of the rolls, so the rolls are the only thing kept. A frame index stored next
 * to them would be a second account of the same fact, and the tenth frame is
 * exactly where two accounts drift apart.
 */

export type Frame = {
  /** What the sheet shows in the little boxes: 'X', '/', '-', or a digit. */
  marks: string[]
  /** Running total through this frame, or null while a bonus is still owed. */
  total: number | null
}

export type Position = {
  /** 0-based frame about to be bowled. 9 is the tenth. */
  frame: number
  /** 0-based ball within that frame. Only the tenth has a ball 2. */
  ball: number
  /** Whether the next ball faces a full rack of ten. */
  fresh: boolean
  over: boolean
}

/** Where the game stands after these rolls. */
export function position(rolls: readonly number[]): Position {
  let at = 0
  for (let frame = 0; frame < 9; frame += 1) {
    if (at >= rolls.length) return { frame, ball: 0, fresh: true, over: false }
    if (rolls[at] === 10) {
      at += 1
      continue
    }
    if (at + 1 >= rolls.length) return { frame, ball: 1, fresh: false, over: false }
    at += 2
  }

  // The tenth: up to three balls, and the rack resets after every strike and
  // after a spare - which is the whole reason it is written out by hand.
  const tenth = rolls.slice(at)
  if (tenth.length === 0) return { frame: 9, ball: 0, fresh: true, over: false }
  if (tenth.length === 1) return { frame: 9, ball: 1, fresh: tenth[0] === 10, over: false }
  if (tenth.length === 2) {
    const [first, second] = tenth
    if (first === 10) return { frame: 9, ball: 2, fresh: second === 10, over: false }
    if (first + second === 10) return { frame: 9, ball: 2, fresh: true, over: false }
  }
  return { frame: 9, ball: tenth.length, fresh: false, over: true }
}

/** One mark for one ball, given what was standing in front of it. */
function mark(pins: number, standing: number): string {
  if (pins === 10 && standing === 10) return 'X'
  if (pins === standing) return '/'
  if (pins === 0) return '-'
  return String(pins)
}

/** The sheet: ten frames, each with its marks and a running total where one is known. */
export function sheet(rolls: readonly number[]): Frame[] {
  const frames: Frame[] = []
  let at = 0
  let running = 0

  /** The next `count` rolls after `from`, summed, or null if they have not happened yet. */
  const bonus = (from: number, count: number): number | null => {
    if (from + count > rolls.length) return null
    let sum = 0
    for (let index = 0; index < count; index += 1) sum += rolls[from + index]
    return sum
  }

  for (let frame = 0; frame < 10; frame += 1) {
    if (at >= rolls.length) {
      frames.push({ marks: [], total: null })
      continue
    }

    if (frame === 9) {
      const tenth = rolls.slice(at)
      const marks: string[] = []
      let standing = 10
      for (const pins of tenth) {
        marks.push(mark(pins, standing))
        standing -= pins
        if (standing === 0) standing = 10
      }
      const done = position(rolls).over
      running += tenth.reduce((sum, pins) => sum + pins, 0)
      frames.push({ marks, total: done ? running : null })
      break
    }

    const first = rolls[at]
    if (first === 10) {
      const extra = bonus(at + 1, 2)
      running = extra == null ? running : running + 10 + extra
      frames.push({ marks: ['', 'X'], total: extra == null ? null : running })
      at += 1
      continue
    }

    const second = rolls[at + 1]
    if (second === undefined) {
      frames.push({ marks: [mark(first, 10)], total: null })
      break
    }

    const marks = [mark(first, 10), mark(second, 10 - first)]
    if (first + second === 10) {
      const extra = bonus(at + 2, 1)
      running = extra == null ? running : running + 10 + extra
      frames.push({ marks, total: extra == null ? null : running })
    } else {
      running += first + second
      frames.push({ marks, total: running })
    }
    at += 2
  }

  // A frame that broke the loop early still leaves the rest of the sheet to draw.
  while (frames.length < 10) frames.push({ marks: [], total: null })

  // A total that is known after one that is not would be a lie about the order
  // things were scored in: hide every total after the first pending one.
  let pending = false
  for (const frame of frames) {
    if (frame.total == null) pending = true
    else if (pending) frame.total = null
  }
  return frames
}

/** The score as it stands, counting only what is settled. */
export function settled(rolls: readonly number[]): number {
  let best = 0
  for (const frame of sheet(rolls)) if (frame.total != null) best = frame.total
  return best
}
