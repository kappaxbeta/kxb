import type { Vec } from '../world'
import { isWeapon, newTally, type Impact, type Phase, type Settings, type Tally, type WeaponKind } from '../rules'
import { isSkill } from '../bots'

/**
 * What is said over the wire, and how little of it is believed.
 *
 * Eight kinds of message. Two are a drumbeat - `STATE`, where everybody is,
 * and `MATCH`, what the owner says is true - and the rest are single events.
 * Losing any one of the events is survivable: a shot is only light, and a
 * death is repeated by the count inside the victim's next `STATE`.
 *
 * Every reader below takes `unknown` and returns null for anything it does not
 * like. The other end is a browser, and a browser is somebody's to edit.
 */

export const STATE = 'ps:state'
export const MATCH = 'ps:match'
export const SHOT = 'ps:shot'
export const LOB = 'ps:lob'
export const CLAIM = 'ps:claim'
export const DIED = 'ps:died'
export const TOOK = 'ps:took'
export const TALLY = 'ps:tally'
export const ASK = 'ps:ask'

/** One body, as numbers in a fixed order; `ROW` names the places. */
export type Row = {
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
  vx: number
  vy: number
  vz: number
  health: number
  shield: number
  holding: WeaponKind
  overdrive: number
  haste: number
  wings: number
  alive: boolean
  grounded: boolean
  deaths: number
  pity: number
  /** Who got them last, and with what: the second copy of the news of a death. */
  killer: string
  weapon: WeaponKind
}

const GUNS: readonly WeaponKind[] = ['blaster', 'scatter', 'rail', 'lobber']
const round = (value: number) => Math.round(value * 100) / 100

export const packRow = (row: Row): unknown[] => [
  round(row.x),
  round(row.y),
  round(row.z),
  round(row.yaw),
  round(row.pitch),
  round(row.vx),
  round(row.vy),
  round(row.vz),
  Math.ceil(row.health),
  Math.ceil(row.shield),
  GUNS.indexOf(row.holding),
  round(row.overdrive),
  round(row.haste),
  round(row.wings),
  row.alive ? 1 : 0,
  row.grounded ? 1 : 0,
  row.deaths,
  row.pity,
  GUNS.indexOf(row.weapon),
  row.killer,
]

const number = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const text = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length <= 80
const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export function readRow(raw: unknown): Row | null {
  if (!Array.isArray(raw) || raw.length < 20 || !raw.slice(0, 19).every(number)) return null
  const at = raw as number[]
  if (Math.abs(at[0]) > 200 || Math.abs(at[1]) > 400 || Math.abs(at[2]) > 200) return null
  return {
    x: at[0],
    y: at[1],
    z: at[2],
    yaw: at[3],
    pitch: at[4],
    vx: at[5],
    vy: at[6],
    vz: at[7],
    health: at[8],
    shield: at[9],
    holding: GUNS[at[10]] ?? 'blaster',
    overdrive: at[11],
    haste: at[12],
    wings: at[13],
    alive: at[14] === 1,
    grounded: at[15] === 1,
    deaths: Math.max(0, Math.floor(at[16])),
    pity: Math.max(0, Math.floor(at[17])),
    weapon: GUNS[at[18]] ?? 'blaster',
    killer: typeof raw[19] === 'string' ? raw[19].slice(0, 80) : '',
  }
}

export type StateWord = {
  from: string
  name: string
  /** The sender's own clock, so late packets can be put back where they belong. */
  t: number
  /** Whether they have been in the room long enough to be trusted with it (./link). */
  settled: boolean
  /** Their body, if they are on the island and not still reading the cover. */
  body: Row | null
  /** Only from the owner. */
  bots: { id: string; row: Row }[] | null
}

export function readState(raw: unknown): StateWord | null {
  if (!object(raw) || !text(raw.from) || !number(raw.t)) return null
  const bots = Array.isArray(raw.bots)
    ? raw.bots.slice(0, 8).flatMap((pair) => {
        const row = Array.isArray(pair) && text(pair[0]) && pair[0].startsWith('bot:') ? readRow(pair[1]) : null
        return row ? [{ id: pair[0] as string, row }] : []
      })
    : null
  return {
    from: raw.from,
    name: typeof raw.name === 'string' ? raw.name.slice(0, 24) : '',
    t: raw.t,
    settled: raw.settled === true,
    body: readRow(raw.body),
    bots,
  }
}

export type MatchWord = {
  from: string
  serial: number
  seed: number
  phase: Phase
  left: number
  settings: Settings
  /** Seconds until each stand is full again. */
  gone: number[]
  /** Score and deaths for everybody the owner has counted. */
  scores: Record<string, [number, number]>
  winner: string | null
}

const PHASES: readonly unknown[] = ['lobby', 'play', 'over']

export function readMatch(raw: unknown): MatchWord | null {
  if (!object(raw) || !text(raw.from) || !number(raw.serial) || !number(raw.seed) || !number(raw.left)) return null
  if (!PHASES.includes(raw.phase)) return null
  const settings = readSettings(raw.settings)
  if (!settings) return null
  const scores: MatchWord['scores'] = {}
  if (object(raw.scores)) {
    for (const [id, pair] of Object.entries(raw.scores).slice(0, 40)) {
      if (Array.isArray(pair) && number(pair[0]) && number(pair[1])) scores[id] = [pair[0], pair[1]]
    }
  }
  return {
    from: raw.from,
    serial: raw.serial,
    seed: raw.seed,
    phase: raw.phase as Phase,
    left: raw.left,
    settings,
    gone: Array.isArray(raw.gone) ? raw.gone.map((value) => (number(value) ? value : 0)) : [],
    scores,
    winner: text(raw.winner) ? raw.winner : null,
  }
}

export function readSettings(raw: unknown): Settings | null {
  if (!object(raw) || !number(raw.seats) || !number(raw.time) || !number(raw.target) || !isSkill(raw.skill)) return null
  return {
    seats: Math.min(8, Math.max(1, Math.floor(raw.seats))),
    skill: raw.skill,
    time: Math.min(3600, Math.max(30, raw.time)),
    target: Math.min(999, Math.max(1, raw.target)),
  }
}

export type ClaimWord = { from: string; to: string; by: string; amount: number; head: boolean; weapon: WeaponKind }

/** More than the hardest thing in the game can do in one go is somebody making it up. */
const MOST_DAMAGE = 330

export function readClaim(raw: unknown): ClaimWord | null {
  if (!object(raw) || !text(raw.from) || !text(raw.to) || !text(raw.by) || !number(raw.amount)) return null
  if (raw.amount <= 0 || raw.amount > MOST_DAMAGE || !isWeapon(raw.weapon)) return null
  return { from: raw.from, to: raw.to, by: raw.by, amount: raw.amount, head: raw.head === true, weapon: raw.weapon }
}

export type DiedWord = { who: string; by: string; weapon: WeaponKind; head: boolean; nth: number }

export function readDied(raw: unknown): DiedWord | null {
  if (!object(raw) || !text(raw.who) || !text(raw.by) || !number(raw.nth) || !isWeapon(raw.weapon)) return null
  return { who: raw.who, by: raw.by, weapon: raw.weapon, head: raw.head === true, nth: raw.nth }
}

export function readTook(raw: unknown): { who: string; stand: number } | null {
  if (!object(raw) || !text(raw.who) || !number(raw.stand)) return null
  return { who: raw.who, stand: raw.stand }
}

const ON: readonly Impact['on'][] = ['land', 'body', 'sky']
export const packVec = (at: Vec): number[] => [round(at.x), round(at.y), round(at.z)]

export function readVec(raw: unknown): Vec | null {
  return Array.isArray(raw) && number(raw[0]) && number(raw[1]) && number(raw[2])
    ? { x: raw[0], y: raw[1], z: raw[2] }
    : null
}

export const packImpact = (end: Impact): number[] => [...packVec(end), ON.indexOf(end.on)]

export type ShotWord = { by: string; weapon: WeaponKind; from: Vec; ends: Impact[]; strong: boolean }

export function readShot(raw: unknown): ShotWord | null {
  if (!object(raw) || !text(raw.by) || !isWeapon(raw.weapon) || !Array.isArray(raw.ends)) return null
  const at = readVec(raw.at)
  if (!at) return null
  const ends = raw.ends.slice(0, 12).flatMap((end) => {
    const spot = readVec(end)
    return spot ? [{ ...spot, on: ON[(end as number[])[3]] ?? 'sky' }] : []
  })
  return { by: raw.by, weapon: raw.weapon, from: at, ends, strong: raw.strong === true }
}

export function readLob(raw: unknown): { by: string; at: Vec; speed: Vec; strong: boolean } | null {
  if (!object(raw) || !text(raw.by)) return null
  const at = readVec(raw.at)
  const speed = readVec(raw.speed)
  return at && speed && Math.hypot(speed.x, speed.y, speed.z) < 80
    ? { by: raw.by, at, speed, strong: raw.strong === true }
    : null
}

export function readTallies(raw: unknown): { id: string; tally: Tally }[] {
  if (!object(raw) || !Array.isArray(raw.rows)) return []
  return raw.rows.slice(0, 12).flatMap((pair) => {
    if (!Array.isArray(pair) || !text(pair[0]) || !object(pair[1])) return []
    const tally = newTally()
    const said = pair[1]
    for (const key of Object.keys(tally) as (keyof Tally)[]) {
      const value = said[key]
      if (key !== 'by' && number(value) && value >= 0) tally[key] = value
    }
    const by = object(said.by) ? said.by : {}
    for (const gun of GUNS) if (number(by[gun])) tally.by[gun] = by[gun] as number
    return [{ id: pair[0], tally }]
  })
}
