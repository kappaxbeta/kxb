/**
 * What you have done, kept in this browser and nowhere else, like every other
 * Pity best score. Reading and writing are both wrapped: storage can be denied
 * outright, and a lap time is not worth a crash.
 */
export type Records = { races: number; wins: number; laps: Record<string, number> }

const KEY = 'pity-racer:records'
const MOST = 60
const NONE: Records = { races: 0, wins: 0, laps: {} }

export function loadRecords(): Records {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as Partial<Records> | null
    const laps = Object.entries(raw?.laps ?? {}).filter(([, time]) => typeof time === 'number' && time > 0)
    return { races: Number(raw?.races) || 0, wins: Number(raw?.wins) || 0, laps: Object.fromEntries(laps) }
  } catch {
    return NONE
  }
}

/** Adds a finished race. The course you set a lap on longest ago is forgotten first. */
export function keepRace(code: string, bestLap: number | null, won: boolean): { records: Records; newBest: boolean } {
  const was = loadRecords()
  const { [code]: before, ...rest } = was.laps
  const newBest = bestLap !== null && (before === undefined || bestLap < before)
  const best = newBest ? bestLap : before
  const laps = Object.fromEntries([...Object.entries(rest), ...(best === undefined ? [] : [[code, best] as const])].slice(-MOST))
  const records = { races: was.races + 1, wins: was.wins + (won ? 1 : 0), laps }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(records))
  } catch {
    // Nowhere to keep it; it was a good lap anyway.
  }
  return { records, newBest }
}
