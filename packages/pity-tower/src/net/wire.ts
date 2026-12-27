import type { Command, Game, Level, Side } from '../sim'
import { LEVELS } from '../sim'

/** What two copies of one night say to each other. Read with suspicion: anybody holding the room can send these. */

/** What somebody pressed START with. */
export type Start = { seed: number; level: Level; side: Side }
export type Hello = { from: string; name: string; keeping: boolean; settled: boolean; night: number; tick: number }
export type Sit = { do: 'sit'; side: Side; person: string | null; name: string }
/** One thing that happened, on which step. Side -1 is the clock itself: somebody sat down or got up. */
export type Deed = [tick: number, side: Side | -1, what: Command | Sit]
export type Beat = { from: string; n: number; night: number; tick: number; paused: boolean; speed: number; deeds: Deed[]; check: [number, number] | null }
export type Ask = { from: string; command?: Command; start?: Start; paused?: boolean; speed?: number; whole?: boolean }
/** The whole night. `n` is the last beat it already contains. `to` is somebody's id, or everybody. */
export type Whole = { from: string; to: string; n: number; night: number; paused: boolean; speed: number; game: unknown }
export const EVERYBODY = '*'

export const HELLO = 'pt-hello'
export const BEAT = 'pt-beat'
export const ASK = 'pt-ask'
export const WHOLE = 'pt-whole'

const record = (raw: unknown): raw is Record<string, unknown> => typeof raw === 'object' && raw !== null
const count = (raw: unknown): raw is number => typeof raw === 'number' && Number.isFinite(raw)
const pace = (raw: unknown): number => (raw === 2 ? 2 : 1)

export function readHello(raw: unknown): Hello | null {
  if (!record(raw) || typeof raw.from !== 'string' || !count(raw.night) || !count(raw.tick)) return null
  return { from: raw.from, name: String(raw.name ?? '').slice(0, 24), keeping: raw.keeping === true, settled: raw.settled === true, night: raw.night, tick: raw.tick }
}

export function readBeat(raw: unknown): Beat | null {
  if (!record(raw) || typeof raw.from !== 'string' || !count(raw.n) || !count(raw.night) || !count(raw.tick) || !Array.isArray(raw.deeds)) return null
  const deeds = raw.deeds.filter((one): one is Deed => Array.isArray(one) && count(one[0]) && [-1, 0, 1].includes(one[1]) && record(one[2]))
  const check = Array.isArray(raw.check) && count(raw.check[0]) && count(raw.check[1]) ? ([raw.check[0], raw.check[1]] as [number, number]) : null
  return { from: raw.from, n: raw.n, night: raw.night, tick: raw.tick, paused: raw.paused === true, speed: pace(raw.speed), deeds, check }
}

export function readAsk(raw: unknown): Ask | null {
  if (!record(raw) || typeof raw.from !== 'string') return null
  const start = readStart(raw.start)
  return {
    from: raw.from,
    ...(record(raw.command) ? { command: raw.command as unknown as Command } : {}),
    ...(start ? { start } : {}),
    ...(typeof raw.paused === 'boolean' ? { paused: raw.paused } : {}),
    ...(count(raw.speed) ? { speed: pace(raw.speed) } : {}),
    ...(raw.whole === true ? { whole: true } : {}),
  }
}

function readStart(raw: unknown): Start | null {
  if (!record(raw) || !Number.isSafeInteger(raw.seed) || !LEVELS.includes(raw.level as Level) || (raw.side !== 0 && raw.side !== 1)) return null
  return { seed: Math.abs(raw.seed as number), level: raw.level as Level, side: raw.side }
}

export function readWhole(raw: unknown): Whole | null {
  if (!record(raw) || typeof raw.from !== 'string' || typeof raw.to !== 'string' || !count(raw.n) || !count(raw.night)) return null
  return { from: raw.from, to: raw.to, n: raw.n, night: raw.night, paused: raw.paused === true, speed: pace(raw.speed), game: raw.game }
}

/** A number for a whole night, so that two people can find out they are not in the same one. */
export function print(game: Game): number {
  const text = JSON.stringify(game)
  let hash = 2166136261
  for (let index = 0; index < text.length; index += 1) hash = Math.imul(hash ^ text.charCodeAt(index), 16777619)
  return hash >>> 0
}
