/** The small questions every reader asks of something that came from outside. */
export const number = (raw: unknown): raw is number => typeof raw === 'number' && Number.isFinite(raw)
/** A whole number that can be a place in a list, or a count. */
export const count = (raw: unknown, below = 1e9): raw is number => Number.isInteger(raw) && (raw as number) >= 0 && (raw as number) < below
export const text = (raw: unknown): raw is string => typeof raw === 'string' && raw.length > 0 && raw.length <= 80
export const object = (raw: unknown): raw is Record<string, unknown> => typeof raw === 'object' && raw !== null && !Array.isArray(raw)

/** All of it or none of it: a list with one bad thing in it is a bad list. */
export function list<T>(raw: unknown, most: number, read: (one: unknown) => T | null): T[] | null {
  if (!Array.isArray(raw) || raw.length > most) return null
  const all = raw.map(read)
  return all.includes(null) ? null : (all as T[])
}
