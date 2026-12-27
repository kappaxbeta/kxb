import { BEASTS, HABITS, LAST_ROOM, MOST_GHOSTS, THINGS, type Run, type Soul } from '../rules'

/**
 * What outlives a run, kept in this browser and nowhere else: your ghosts, how
 * many goes you have had, and the run you are in the middle of.
 *
 * Everything is wrapped, because storage can be denied outright (a sandboxed
 * frame, a locked-down browser) and none of this is worth a crash. What comes
 * back is checked, because it may be from an older version.
 */
export interface Shelf {
  souls: Soul[]
  /** The number of the next try. */
  no: number
  /** The furthest room, from 0; -1 before there is one. */
  best: number
  /** How often you have got out, and the fewest tries it ever took. */
  outs: number
  fewest: number
}

const SHELF = 'pity-dungeon:shelf'
const RUN = 'pity-dungeon:run'
export const EMPTY: Shelf = { souls: [], no: 1, best: -1, outs: 0, fewest: 0 }

function read(key: string): unknown {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Nowhere to keep it. The run goes on; it just cannot be picked up again.
  }
}

const count = (raw: unknown, least: number): number => (Number.isInteger(raw) && (raw as number) >= least ? (raw as number) : least)
const isSoul = (raw: unknown): raw is Soul => {
  const one = raw as Partial<Soul> | null
  return !!one && Number.isInteger(one.no) && Number.isInteger(one.room) && (HABITS as readonly unknown[]).includes(one.habit)
}

export function readShelf(): Shelf {
  const found = read(SHELF) as Partial<Shelf> | null
  if (!found || typeof found !== 'object') return EMPTY
  const souls = (Array.isArray(found.souls) ? found.souls : []).filter(isSoul).slice(-MOST_GHOSTS)
  return { souls, no: Math.max(count(found.no, 1), ...souls.map((soul) => soul.no + 1)), best: Math.min(LAST_ROOM, count(found.best, -1)), outs: count(found.outs, 0), fewest: count(found.fewest, 0) }
}

export const keepShelf = (shelf: Shelf) => write(SHELF, shelf)
export const keepRun = (run: Run | null) => write(RUN, run)

/** Only a run that can still be played: one that is over has already left what it leaves. */
export function readRun(): Run | null {
  const found = read(RUN) as Run | null
  if (!found || found.v !== 1 || !found.you || !(found.room >= 0 && found.room <= LAST_ROOM)) return null
  const { beasts, ghosts, things, walls, stage } = found
  if (![beasts, ghosts, things, walls].every(Array.isArray) || (stage?.at !== 'play' && stage?.at !== 'offer')) return null
  if (!beasts.every((one) => one.kind in BEASTS && one.plan) || !ghosts.every(isSoul) || !things.every((one) => one in THINGS)) return null
  if (stage.at === 'offer' && !(Array.isArray(stage.things) && stage.things.every((one) => one in THINGS))) return null
  return found
}
