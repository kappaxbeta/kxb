import { DIRS, type Dir } from '../rules'

/**
 * What outlives a visit, kept in this browser and nowhere else: which puzzle
 * you are at, how you did, and the tilts of the one you are in the middle of.
 * There is nothing more to a puzzle than its number and those.
 *
 * Everything is wrapped, because storage can be denied outright (a sandboxed
 * frame, a locked-down browser) and none of this is worth a crash. What comes
 * back is checked, because it may be from an older version.
 */
export interface Shelf {
  /** The one on the table. */
  no: number
  /** The furthest one there is a way to: everything before it has been seen. */
  far: number
  /** Solved all by yourself, and solved with a little pity. */
  alone: number
  helped: number
  /** The tilts so far in `no`, and whether somebody was asked. */
  way: Dir[]
  asked: boolean
}

const KEY = 'pity-huddle:shelf'
export const EMPTY: Shelf = { no: 1, far: 1, alone: 0, helped: 0, way: [], asked: false }
/** Past this a number stops being its own seed. Nobody has complained yet. */
const LAST = 2 ** 31

const count = (raw: unknown, least: number): number => (Number.isInteger(raw) && (raw as number) >= least ? Math.min(LAST, raw as number) : least)

export function readShelf(): Shelf {
  let found: Partial<Shelf> | null = null
  try {
    found = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as Partial<Shelf> | null
  } catch {
    return EMPTY
  }
  if (!found || typeof found !== 'object') return EMPTY
  const far = count(found.far, 1)
  const way = Array.isArray(found.way) ? found.way.filter((dir): dir is Dir => (DIRS as readonly unknown[]).includes(dir)) : []
  return { no: Math.min(far, count(found.no, 1)), far, alone: count(found.alone, 0), helped: count(found.helped, 0), way, asked: found.asked === true }
}

export function keepShelf(shelf: Shelf): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(shelf))
  } catch {
    // Nowhere to keep it. The puzzle goes on; it just cannot be picked up again.
  }
}
