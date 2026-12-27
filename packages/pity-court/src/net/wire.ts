import type { Card } from '../cases'
import { isCard } from '../cases'
import { clean, LETTERS } from '../rules'
import type { Court } from '../rules'
import { readCourt } from './read-court'
import { list, number, object, text } from './readers'

/**
 * What is said over the wire, and how little of it is believed.
 *
 * `HERE` is everybody: I am here, and this is all I have done in this case.
 * `COURT` is only whoever runs it: the whole court. `ASK` is a button that is
 * not part of a case. Readers take `unknown`, and return null for what they do
 * not like: the other end is a browser, and a browser is somebody's to edit.
 */
export const HERE = 'pc:here'
export const COURT = 'pc:court'
export const ASK = 'pc:ask'

/**
 * Everything one person has done in one case, said again and again until the
 * court shows it. So a lost word costs a second and nothing else, and somebody
 * who takes over running the court is told all of it without having to ask.
 */
export type Doings = {
  serial: number
  no: number
  texts: string[]
  /** Which excuse, by its place in the order they were read. */
  vote: number
  plays: Card[]
  seen: boolean
}
export type HereWord = { from: string; name: string; settled: boolean; doings: Doings | null }
export type CourtWord = { from: string; court: Court }
export type AskWord = { from: string; ask: 'begin' | 'adjourn' }

/** Names are shown to everybody and typed by somebody. */
export const nameOf = (raw: unknown): string => (typeof raw === 'string' ? clean(raw, 20) : '')

export function readHere(raw: unknown): HereWord | null {
  if (!object(raw) || !text(raw.from)) return null
  return { from: raw.from, name: nameOf(raw.name), settled: raw.settled === true, doings: readDoings(raw.doings) }
}

function readDoings(raw: unknown): Doings | null {
  if (!object(raw) || !number(raw.serial) || !number(raw.no) || !number(raw.vote)) return null
  const texts = list(raw.texts, 2, (one) => (typeof one === 'string' && one.length <= LETTERS * 4 ? one : null))
  const plays = list(raw.plays, 7, (one) => (isCard(one) ? one : null))
  if (!texts || !plays) return null
  return { serial: raw.serial, no: raw.no, texts, vote: raw.vote, plays, seen: raw.seen === true }
}

export function readAsk(raw: unknown): AskWord | null {
  if (!object(raw) || !text(raw.from)) return null
  return raw.ask === 'begin' || raw.ask === 'adjourn' ? { from: raw.from, ask: raw.ask } : null
}

export function readCourtWord(raw: unknown): CourtWord | null {
  if (!object(raw) || !text(raw.from)) return null
  const court = readCourt(raw.court)
  return court && { from: raw.from, court }
}
