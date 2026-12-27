/** What it is worth, and how fast it gets. */

const CLEARS = [0, 100, 300, 500, 800] as const

/** Ten lines a level, starting at one. */
export const levelAt = (lines: number): number => Math.floor(lines / 10) + 1

/**
 * A clear's points. Four at once straight after four at once is worth half as
 * much again, and clearing on consecutive pieces adds a little each time.
 */
export function pointsFor(lines: number, level: number, streak: number, again: boolean): number {
  const base = CLEARS[lines] * (lines === 4 && again ? 1.5 : 1)
  return Math.round((base + 50 * streak) * level)
}

/**
 * How long a piece waits on each row.
 *
 * Held at level 20: past there the curve is a piece that has landed before it
 * is drawn, and the formula itself goes negative-based not long after.
 */
export function gravityMs(level: number): number {
  const at = Math.min(level, 20) - 1
  return 1000 * (0.8 - at * 0.007) ** at
}
