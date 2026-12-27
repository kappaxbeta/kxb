import type { Command, Game } from '../sim'

/** What two copies of one war say to each other. Read with suspicion: anybody holding the room can send these. */

/** Still here, who I am, and whether I am the one keeping the clock. */
export type Hello = { from: string; name: string; seat: number; keeping: boolean; tick: number; settled: boolean; version: number }
/** One thing that happened, on which step, by which empire. Empire -1 is the clock itself: somebody sat down or got up. */
export type Deed = [tick: number, empire: number, what: Command | Chair]
export type Chair = { do: 'chair'; empire: number; away: boolean; name?: string }
export type Beat = { from: string; n: number; tick: number; speed: number; paused: boolean; deeds: Deed[]; check: [number, number] | null; version: number }
export type Ask = { from: string; seat: number; command?: Command; whole?: boolean; speed?: number; paused?: boolean; save?: boolean }
/** The whole war, squeezed. `n` is the last beat it already contains. */
export type Whole = { from: string; to: string; n: number; packed: string }

export const HELLO = 'vh-hello'
export const BEAT = 'vh-beat'
export const ASK = 'vh-ask'
export const WHOLE = 'vh-whole'

const record = (raw: unknown): raw is Record<string, unknown> => typeof raw === 'object' && raw !== null
const count = (raw: unknown): raw is number => typeof raw === 'number' && Number.isFinite(raw)

export function readHello(raw: unknown): Hello | null {
  if (!record(raw) || typeof raw.from !== 'string' || !count(raw.tick) || !count(raw.seat)) return null
  return { from: raw.from, name: String(raw.name ?? '').slice(0, 40), seat: raw.seat, keeping: raw.keeping === true, tick: raw.tick, settled: raw.settled === true, version: count(raw.version) ? raw.version : 0 }
}
export function readBeat(raw: unknown): Beat | null {
  if (!record(raw) || typeof raw.from !== 'string' || !count(raw.n) || !count(raw.tick) || !Array.isArray(raw.deeds)) return null
  const deeds = raw.deeds.filter((one): one is Deed => Array.isArray(one) && count(one[0]) && count(one[1]) && record(one[2]))
  const check = Array.isArray(raw.check) && count(raw.check[0]) && count(raw.check[1]) ? ([raw.check[0], raw.check[1]] as [number, number]) : null
  return { from: raw.from, n: raw.n, tick: raw.tick, speed: count(raw.speed) ? raw.speed : 1, paused: raw.paused === true, deeds, check, version: count(raw.version) ? raw.version : 0 }
}
export function readAsk(raw: unknown): Ask | null {
  if (!record(raw) || typeof raw.from !== 'string' || !count(raw.seat)) return null
  return {
    from: raw.from,
    seat: raw.seat,
    ...(record(raw.command) ? { command: raw.command as unknown as Command } : {}),
    ...(raw.whole === true ? { whole: true } : {}),
    ...(count(raw.speed) ? { speed: raw.speed } : {}),
    ...(typeof raw.paused === 'boolean' ? { paused: raw.paused } : {}),
    ...(raw.save === true ? { save: true } : {}),
  }
}
export function readWhole(raw: unknown): Whole | null {
  if (!record(raw) || typeof raw.from !== 'string' || typeof raw.to !== 'string' || !count(raw.n) || typeof raw.packed !== 'string') return null
  return { from: raw.from, to: raw.to, n: raw.n, packed: raw.packed }
}

/** A number for a whole war, so two people can find out they are not in the same one. */
export function print(game: Game): number {
  const text = JSON.stringify(game)
  let hash = 2166136261
  for (let index = 0; index < text.length; index += 1) hash = Math.imul(hash ^ text.charCodeAt(index), 16777619)
  return hash >>> 0
}
