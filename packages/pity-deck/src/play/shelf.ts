import { isFace } from '../cards'
import { RIVALS } from '../rivals'
import type { Run } from '../rules'

/**
 * What outlives a run, kept in this browser and nowhere else: the best score,
 * the cards you were allowed to keep, and the run you are in the middle of.
 *
 * Everything is wrapped, because storage can be denied outright (a sandboxed
 * frame, a locked-down browser) and none of this is worth a crash. What comes
 * back is checked, because the cards in it may be from an older version.
 */
export interface Shelf {
  best: number
  /** Cards the next run starts with, oldest first. */
  keepsakes: string[]
}

export const KEEPSAKES = 3
const SHELF = 'pity-deck:shelf'
const RUN = 'pity-deck:run'
export const EMPTY: Shelf = { best: 0, keepsakes: [] }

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

export function readShelf(): Shelf {
  const found = read(SHELF) as Partial<Shelf> | null
  if (!found || typeof found !== 'object') return EMPTY
  return {
    best: Number(found.best) || 0,
    keepsakes: (Array.isArray(found.keepsakes) ? found.keepsakes : []).filter((id) => typeof id === 'string' && isFace(id)).slice(-KEEPSAKES),
  }
}

export const keepShelf = (shelf: Shelf) => write(SHELF, shelf)
export const keepRun = (run: Run | null) => write(RUN, run)

export function readRun(): Run | null {
  const found = read(RUN) as Run | null
  if (!found || found.v !== 1 || !RIVALS[found.rung]) return null
  const { deck, fight, stage } = found
  if (!Array.isArray(deck) || !fight || !stage) return null
  const piles = [deck, fight.draw, fight.hand, fight.used, fight.played]
  if (!piles.every((pile) => Array.isArray(pile) && pile.every((card) => isFace(card?.id)))) return null
  if ('offer' in stage && !stage.offer.every(isFace)) return null
  return found
}
