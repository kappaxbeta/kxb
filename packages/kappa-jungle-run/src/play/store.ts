/**
 * What is remembered between visits, in this browser and nowhere else: how far
 * the best run got, the most balls in one, and which colour he was.
 *
 * Every read and write is wrapped, because storage can be denied outright (a
 * sandboxed frame, a locked-down browser) and no record is worth a crash.
 */
const KEY = 'kappa-jungle-run'

export interface Kept {
  far: number
  found: number
  dragon: string | null
}

export function recall(): Kept {
  try {
    const kept = JSON.parse(window.localStorage.getItem(KEY) ?? '{}') as Partial<Kept>
    return { far: Number(kept.far) || 0, found: Number(kept.found) || 0, dragon: typeof kept.dragon === 'string' ? kept.dragon : null }
  } catch {
    return { far: 0, found: 0, dragon: null }
  }
}

export function keep(change: Partial<Kept>): Kept {
  const kept = { ...recall(), ...change }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(kept))
  } catch {
    // Nowhere to put it. It was a good run anyway.
  }
  return kept
}
