/**
 * How the nights go: how long the sun takes, how much has to be in the bucket
 * by the time it is gone, and how much meaner the sea is than yesterday.
 */
export const DAY = 60

const FIRST = 300

/** Points in the bucket before dark. Climbs a little faster than a straight line. */
export function quota(night: number): number {
  const n = night - 1
  return Math.round((FIRST + 260 * n + 110 * n * n) / 10) * 10
}

/** Multiplies how hard everything pulls. */
export const temper = (night: number) => 1 + 0.08 * (night - 1)

/** Seconds of notice before a fish runs. Shorter every night, and never shorter than a hand can follow. */
export const notice = (night: number) => Math.max(0.26, 0.5 - 0.035 * (night - 1))

/** Jellyfish about: none on the first night, when there is enough to learn. */
export const jellies = (night: number) => Math.min(4, Math.floor(night / 2))

/** After every third night somebody leaves a spare lure on the pier. */
export const spareAfter = (night: number) => night % 3 === 0
