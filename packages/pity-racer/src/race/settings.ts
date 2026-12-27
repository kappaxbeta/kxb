/** What you choose before a race. */

export type Pace = 'chill' | 'fast' | 'insane'

export type Settings = {
  /** Cars on the grid, people included; bots take what is left. */
  cars: number
  laps: number
  pace: Pace
}

export const MOST_CARS = 12
export const LAPS = [1, 2, 3, 5] as const
export const PACES: readonly Pace[] = ['chill', 'fast', 'insane']

/** `speed` is everybody's; `bots` is how much of it the bots know how to use. */
export const PACE: Record<Pace, { label: string; speed: number; bots: number }> = {
  chill: { label: 'CHILL', speed: 0.8, bots: 0.9 },
  fast: { label: 'FAST', speed: 1, bots: 0.96 },
  insane: { label: 'INSANE', speed: 1.2, bots: 1 },
}

export const DEFAULTS: Settings = { cars: 6, laps: 3, pace: 'fast' }

/** Settings from anywhere - a link, a socket - made into settings a race can run on. */
export function tidy(raw: Partial<Settings>): Settings {
  const whole = (value: unknown, low: number, high: number, or: number) =>
    typeof value === 'number' && Number.isFinite(value) ? Math.min(high, Math.max(low, Math.round(value))) : or
  return {
    cars: whole(raw.cars, 1, MOST_CARS, DEFAULTS.cars),
    laps: whole(raw.laps, 1, 9, DEFAULTS.laps),
    pace: raw.pace && PACES.includes(raw.pace) ? raw.pace : DEFAULTS.pace,
  }
}
