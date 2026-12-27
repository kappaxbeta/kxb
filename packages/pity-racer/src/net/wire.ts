import { ITEM_NAMES, tidy, type Car, type Entry, type Phase, type Settings, type Shot } from '../race'

/**
 * What is said over the wire, and how little of it is believed.
 *
 * Two messages are a drumbeat - `STATE`, the cars I am driving, and `RACE`,
 * what the owner says is true - and the rest are single events. Losing any one
 * event is survivable: a box comes back a little early, a shot is not seen.
 *
 * Every reader takes `unknown` and returns null for anything it does not like.
 * The other end is a browser, and a browser is somebody's to edit.
 */

export const STATE = 'pr:state'
export const RACE = 'pr:race'
export const SHOT = 'pr:shot'
export const HIT = 'pr:hit'
export const BOX = 'pr:box'
export const STORM = 'pr:storm'
export const ASK = 'pr:ask'

/** One car. On a road that is only a handful of numbers, whatever shape the road is. */
export type Row = Pick<
  Car,
  's' | 'x' | 'nose' | 'speed' | 'sliding' | 'charge' | 'boost' | 'spin' | 'star' | 'dazed' | 'shield' | 'item' | 'finished' | 'bestLap' | 'lapAt' | 'lean' | 'uses'
>

export type StateWord = { from: string; name: string; t: number; settled: boolean; serial: number; rows: { id: string; row: Row }[] }
export type RaceWord = {
  from: string
  serial: number
  seed: number
  phase: Phase
  time: number
  settings: Settings
  roster: Entry[]
}

const round = (value: number) => Math.round(value * 100) / 100

export const packRow = (car: Row): unknown[] => [
  round(car.s),
  round(car.x),
  round(car.nose),
  round(car.speed),
  car.sliding,
  round(car.charge),
  round(car.boost),
  round(car.spin),
  round(car.star),
  round(car.dazed),
  car.shield ? 1 : 0,
  car.item ? ITEM_NAMES.indexOf(car.item) : -1,
  car.finished === null ? -1 : Math.round(car.finished * 1000) / 1000,
  car.bestLap === null ? -1 : Math.round(car.bestLap * 1000) / 1000,
  round(car.lapAt),
  round(car.lean),
  car.uses,
]

const number = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const text = (value: unknown, most = 80): value is string => typeof value === 'string' && value.length > 0 && value.length <= most
const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const within = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

const FIELDS = 17
const MANY = 16

export function readRow(raw: unknown): Row | null {
  if (!Array.isArray(raw) || raw.length < FIELDS || !raw.slice(0, FIELDS).every(number)) return null
  const at = raw as number[]
  if (Math.abs(at[0]) > 1e5) return null
  return {
    s: at[0],
    x: within(at[1], -12, 12),
    nose: within(at[2], -1, 1),
    speed: within(at[3], 0, 140),
    sliding: Math.sign(at[4]),
    charge: within(at[5], 0, 9),
    boost: within(at[6], 0, 4),
    spin: within(at[7], 0, 3),
    star: within(at[8], 0, 9),
    dazed: within(at[9], 0, 5),
    shield: at[10] === 1,
    item: ITEM_NAMES[at[11]] ?? null,
    finished: at[12] < 0 ? null : at[12],
    bestLap: at[13] < 0 ? null : at[13],
    lapAt: at[14],
    lean: within(at[15], -1, 1),
    uses: within(Math.round(at[16]), 0, 3),
  }
}

export function readState(raw: unknown): StateWord | null {
  if (!object(raw) || !text(raw.from) || !number(raw.t) || !number(raw.serial) || !Array.isArray(raw.rows)) return null
  const rows = raw.rows.slice(0, MANY).flatMap((entry) => {
    if (!Array.isArray(entry) || !text(entry[0])) return []
    const row = readRow(entry[1])
    return row ? [{ id: entry[0], row }] : []
  })
  return { from: raw.from, name: text(raw.name) ? raw.name.slice(0, 24) : 'SOMEONE', t: raw.t, settled: raw.settled === true, serial: raw.serial, rows }
}

const PHASES: readonly Phase[] = ['lobby', 'count', 'race', 'over']

export function readRace(raw: unknown): RaceWord | null {
  if (!object(raw) || !text(raw.from) || !number(raw.serial) || !number(raw.seed) || !number(raw.time)) return null
  const phase = PHASES.find((one) => one === raw.phase)
  if (!phase || !object(raw.settings) || !Array.isArray(raw.roster) || raw.seed < 0) return null
  const roster = raw.roster.slice(0, MANY).flatMap((entry): Entry[] =>
    Array.isArray(entry) && text(entry[0]) && text(entry[1]) ? [{ id: entry[0], name: entry[1].slice(0, 24), bot: entry[2] === 1 }] : [],
  )
  return { from: raw.from, serial: raw.serial, seed: Math.floor(raw.seed), phase, time: raw.time, settings: tidy(raw.settings), roster }
}

export const packShot = (shot: Shot): Shot => ({
  ...shot,
  s: round(shot.s),
  x: round(shot.x),
  speed: round(shot.speed),
  drift: round(shot.drift),
  age: round(shot.age),
})

export function readShot(raw: unknown): Shot | null {
  if (!object(raw) || !text(raw.id, 200) || !text(raw.by)) return null
  const { kind, s, x, speed, drift, prey } = raw
  if (kind !== 'pulse' && kind !== 'seeker' && kind !== 'mine') return null
  if (!number(s) || !number(x) || !number(speed) || !number(drift)) return null
  return {
    id: raw.id,
    kind,
    by: raw.by,
    s,
    x: within(x, -9, 9),
    speed: within(speed, 0, 160),
    drift: within(drift, -30, 30),
    prey: text(prey) ? prey : null,
    age: 0,
  }
}

export type HitWord = { who: string; by: string; shot: string | null; blocked: boolean }

export function readHit(raw: unknown): HitWord | null {
  if (!object(raw) || !text(raw.who) || !text(raw.by)) return null
  return { who: raw.who, by: raw.by, shot: text(raw.shot, 200) ? raw.shot : null, blocked: raw.blocked === true }
}
