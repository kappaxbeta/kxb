/**
 * The best score, kept in this browser and nowhere else - Pity's argument:
 * asking the platform for `persistence` would buy a score that follows an
 * account and cost everybody without one the game.
 *
 * Both directions are wrapped, because storage can be denied outright (a
 * sandboxed frame, a locked-down browser) and a high score is not worth a
 * crash.
 */
const KEY = 'pity-invasion:best'

export function readBest(): number {
  try {
    return Number(window.localStorage.getItem(KEY)) || 0
  } catch {
    return 0
  }
}

export function keepBest(score: number): number {
  const best = Math.max(readBest(), score)
  try {
    window.localStorage.setItem(KEY, String(best))
  } catch {
    // Nowhere to keep it; it was a good score anyway.
  }
  return best
}
