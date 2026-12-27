import { growNight, MOST_SEED } from '../night'
import { JOBS, MOST, type Bag, type Cue, type DoorState, type Guard, type Heist, type Job, type Thief } from '../rules'

/**
 * What is said over the wire, and how little of it is believed.
 *
 * `HERE` is everybody, eight times a second while they walk and now and then
 * when they do not: I am here, this is where I stand. `NIGHT` is only whoever is
 * running it: the whole heist, five times a second, so a lost one costs a fifth
 * of a second and nothing else. `ASK` is everything
 * a button does. Readers take `unknown`, and return null for what they do not
 * like: the other end is a browser, and a browser is somebody's to edit.
 */
export const HERE = 'ph:here'
export const NIGHT = 'ph:night'
export const ASK = 'ph:ask'

export type Pose = { x: number; y: number; fx: number; fy: number; moving: boolean }
export type HereWord = {
  from: string
  name: string
  /** The sender's own clock, so late packets can be put back where they belong. */
  t: number
  settled: boolean
  /** Which night they are standing in: a place from the last one means nothing in this one. */
  serial: number
  pose: Pose
  drops: number
  /** The last mark they made, and how many that makes. */
  mark: Mark | null
}
export type Mark = { n: number; x: number; y: number }
export type NightWord = { from: string; heist: Heist; cues: Cue[] }
export type AskWord = { from: string; start?: boolean; job?: Job }

const number = (raw: unknown): raw is number => typeof raw === 'number' && Number.isFinite(raw)
const text = (raw: unknown): raw is string => typeof raw === 'string' && raw.length > 0 && raw.length <= 80
const object = (raw: unknown): raw is Record<string, unknown> => typeof raw === 'object' && raw !== null && !Array.isArray(raw)
const spot = (raw: Record<string, unknown>): boolean => number(raw.x) && number(raw.y) && Math.abs(raw.x) < 60 && Math.abs(raw.y) < 60
const isJob = (raw: unknown): raw is Job => (JOBS as readonly unknown[]).includes(raw)

export const round = (value: number): number => Math.round(value * 100) / 100

export function readHere(raw: unknown): HereWord | null {
  if (!object(raw) || !text(raw.from) || !number(raw.t) || !number(raw.serial) || !object(raw.pose) || !spot(raw.pose)) return null
  const { x, y, fx, fy, moving } = raw.pose
  if (!number(fx) || !number(fy)) return null
  const mark = object(raw.mark) && spot(raw.mark) && number(raw.mark.n) ? { n: raw.mark.n, x: raw.mark.x as number, y: raw.mark.y as number } : null
  return {
    from: raw.from,
    name: typeof raw.name === 'string' ? raw.name.slice(0, 24) : '',
    t: raw.t,
    settled: raw.settled === true,
    serial: raw.serial,
    pose: { x: x as number, y: y as number, fx, fy, moving: moving === true },
    drops: number(raw.drops) ? raw.drops : 0,
    mark,
  }
}

export function readAsk(raw: unknown): AskWord | null {
  if (!object(raw) || !text(raw.from)) return null
  return { from: raw.from, ...(raw.start === true ? { start: true } : {}), ...(isJob(raw.job) ? { job: raw.job } : {}) }
}

/** The heist, with its numbers cut to centimetres. */
export function packHeist(heist: Heist): Heist {
  return JSON.parse(JSON.stringify(heist, (_, value: unknown) => (typeof value === 'number' ? round(value) : value))) as Heist
}

export function readNight(raw: unknown): NightWord | null {
  if (!object(raw) || !text(raw.from)) return null
  const heist = readHeist(raw.heist)
  if (!heist) return null
  const cues = Array.isArray(raw.cues) ? raw.cues.slice(0, 40).filter((cue): cue is Cue => object(cue) && typeof cue.type === 'string') : []
  return { from: raw.from, heist, cues }
}

const COUNTS = ['serial', 'seed', 'clock', 'left', 'alarm', 'alert', 'bank', 'leaving', 'lonely', 'biscuits'] as const

/** A heist from outside: every number a number, and as many guards, bags and doors as that night really has. */
export function readHeist(raw: unknown): Heist | null {
  if (!object(raw) || !COUNTS.every((key) => number(raw[key]))) return null
  const { seed, phase, ending } = raw
  if (phase !== 'lobby' && phase !== 'night' && phase !== 'done') return null
  if (!Number.isInteger(seed) || (seed as number) < 0 || (seed as number) >= MOST_SEED) return null
  const night = growNight(seed as number)
  const thieves = list(raw.thieves, readThief)
  const guards = list(raw.guards, readGuard)
  const bags = list(raw.bags, readBag)
  const doors = list(raw.doors, readDoor)
  if (!thieves || !guards || !bags || !doors) return null
  if (thieves.length > MOST || guards.length !== night.rounds.length || bags.length !== night.loot.length || doors.length !== night.plan.doors.length) return null
  if (thieves.some((one) => one.held >= guards.length)) return null
  const counts = Object.fromEntries(COUNTS.map((key) => [key, raw[key]])) as Pick<Heist, (typeof COUNTS)[number]>
  return { ...counts, phase, ending: ending === 'away' || ending === 'shutters' || ending === 'alone' ? ending : '', thieves, guards, bags, doors }
}

function list<T>(raw: unknown, read: (one: unknown) => T | null): T[] | null {
  if (!Array.isArray(raw) || raw.length > 60) return null
  const all = raw.map(read)
  return all.includes(null) ? null : (all as T[])
}

function readThief(raw: unknown): Thief | null {
  if (!object(raw) || !text(raw.id) || !spot(raw) || !Array.isArray(raw.jobs)) return null
  if (![raw.fx, raw.fy, raw.meter, raw.held, raw.biscuits, raw.hauled, raw.drops].every(number)) return null
  return { ...(raw as unknown as Thief), name: String(raw.name ?? '').slice(0, 24), jobs: raw.jobs.filter(isJob) }
}
function readGuard(raw: unknown): Guard | null {
  if (!object(raw) || !spot(raw) || ![raw.fx, raw.fy, raw.step, raw.wait].every(number)) return null
  if (!Number.isInteger(raw.step) || (raw.step as number) < 0 || typeof raw.whom !== 'string') return null
  return raw.mind === 'round' || raw.mind === 'escort' || raw.mind === 'back' ? (raw as unknown as Guard) : null
}
const readBag = (raw: unknown): Bag | null =>
  object(raw) && spot(raw) && typeof raw.by === 'string' && typeof raw.shy === 'string' && typeof raw.out === 'boolean' ? (raw as unknown as Bag) : null
const readDoor = (raw: unknown): DoorState | null =>
  object(raw) && typeof raw.open === 'boolean' && typeof raw.due === 'boolean' && number(raw.work) ? (raw as unknown as DoorState) : null
