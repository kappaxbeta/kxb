import { parseXpRef } from '@/domain/xps/ref'

/**
 * The levels we put at the front of the store, in this order.
 *
 * ---------------------------------------------------------------------------
 * Why a list in code
 * ---------------------------------------------------------------------------
 * The store is otherwise the space's projects newest first and then the files
 * we ship in alphabetical order - which put the games people actually came to
 * play (boxing, bowling, the card game) somewhere in the middle of twenty-odd
 * cartridges, between a probe level and a tutorial room. This is an editorial
 * choice and not a property of a level, so it does not belong in the document,
 * and five ids do not earn a column in `builtin_xps` yet. The day the
 * backoffice wants to reorder this, that overlay is where it moves.
 *
 * Builtin file ids, without the extension. An id that is not shipped, or is
 * switched off in the overlay, simply has no row to lift - nothing breaks.
 */
export const FEATURED_XPS: readonly string[] = [
  'kappa-paradise',
  'kappa-jungle-run',
  'pity-huddle',
  'pity-dungeon',
  'pity-court',
  'pity-deck',
  'pity-heist',
  'pity-fishing',
  'pity-tower',
  'pity-empire',
  'pity-racer',
  'pity-shooter',
  'pity-asteroid',
  'pity-invasion',
  'pity-king',
  'kappa-digital',
  'pity-pinball',
  'pity-golf',
  'pity-picker',
  'boxing',
  'pity-bowling',
  'pity-bowling-2d',
  'maumau',
  'pity',
]

/** Where a reference sits in the featured list, or -1 when it is not on it. */
function rankOf(reference: string): number {
  const parsed = parseXpRef(reference)
  return parsed?.kind === 'builtin' ? FEATURED_XPS.indexOf(parsed.id) : -1
}

/**
 * The featured ones first, in the list's order; everything else after, in the
 * order it came in.
 *
 * Stable on purpose: what follows the featured block is still whatever order
 * the caller had chosen - newest project first, then the files - and this only
 * lifts rows out of it.
 */
export function featuredFirst<T>(rows: readonly T[], refOf: (row: T) => string): T[] {
  const lifted = rows
    .map((row) => ({ row, rank: rankOf(refOf(row)) }))
    .filter((entry) => entry.rank >= 0)
    .sort((a, b) => a.rank - b.rank)
    .map((entry) => entry.row)

  return [...lifted, ...rows.filter((row) => rankOf(refOf(row)) < 0)]
}
