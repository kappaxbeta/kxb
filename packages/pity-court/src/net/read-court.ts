import { CRIMES, isCard } from '../cases'
import { clean, HAND, LETTERS, MOST, PHASES, type Court, type Excuse, type Person, type Phase, type Play, type Trial, type Vote } from '../rules'
import { count, list, number, object, text } from './readers'

/** A court from outside: rebuilt field by field, so nothing comes along that was not asked for. */
export function readCourt(raw: unknown): Court | null {
  if (!object(raw) || !(PHASES as readonly unknown[]).includes(raw.phase)) return null
  const { rng, serial, left, quiet, laps } = raw
  if (!count(rng, 2 ** 32) || !count(serial) || !number(left) || !number(quiet) || !count(laps, 9)) return null
  const people = list(raw.people, MOST, readPerson)
  const used = list(raw.used, CRIMES.length, (one) => (count(one, CRIMES.length) ? one : null))
  const trial = raw.trial === null ? null : readTrial(raw.trial)
  if (!people || !used || (raw.trial !== null && !trial)) return null
  const phase = raw.phase as Phase
  // Every page but the first and the last is about a case.
  if (!trial && phase !== 'lobby' && phase !== 'done') return null
  return { rng, serial, phase, left, quiet, laps, people, used, trial, best: readBest(raw.best) }
}

const name = (raw: unknown): string => (typeof raw === 'string' ? clean(raw, 20) : '')

function readPerson(raw: unknown): Person | null {
  if (!object(raw) || !text(raw.id) || !count(raw.score) || !count(raw.accused) || !count(raw.pitied)) return null
  const hand = list(raw.hand, HAND, (one) => (isCard(one) ? one : null))
  return hand && { id: raw.id, name: name(raw.name), here: raw.here === true, seated: raw.seated === true, score: raw.score, accused: raw.accused, hand, pitied: raw.pitied }
}

function readTrial(raw: unknown): Trial | null {
  if (!object(raw) || !count(raw.no) || !count(raw.crime, CRIMES.length) || !text(raw.accused) || !count(raw.words, 100)) return null
  const excuses = list(raw.excuses, MOST * 2, readExcuse)
  if (!excuses || !count(raw.shown, excuses.length + 1)) return null
  const votes = list(raw.votes, MOST, (one): Vote | null => (object(one) && text(one.by) && count(one.for, excuses.length) ? { by: one.by, for: one.for } : null))
  const plays = list(raw.plays, MOST * HAND, readPlay)
  const seen = list(raw.seen, MOST, (one) => (text(one) ? one : null))
  if (!votes || !plays || !seen || typeof raw.sorry !== 'string' || !(raw.gift === '' || isCard(raw.gift))) return null
  return {
    no: raw.no, crime: raw.crime, accused: raw.accused, excuses, shown: raw.shown, votes, plays, late: raw.late === true, seen,
    sorry: raw.sorry.slice(0, 80), gift: raw.gift, words: raw.words,
  }
}

function readExcuse(raw: unknown): Excuse | null {
  if (!object(raw) || !text(raw.by) || typeof raw.text !== 'string') return null
  const said = clean(raw.text, LETTERS)
  return said ? { by: raw.by, text: said } : null
}
const readPlay = (raw: unknown): Play | null =>
  object(raw) && text(raw.by) && isCard(raw.card) && typeof raw.at === 'string' ? { by: raw.by, card: raw.card, at: raw.at.slice(0, 80) } : null

function readBest(raw: unknown): Court['best'] {
  const excuse = readExcuse(raw)
  if (!excuse || !object(raw) || !count(raw.votes) || !count(raw.crime, CRIMES.length)) return null
  return { ...excuse, votes: raw.votes, crime: raw.crime, name: name(raw.name) }
}
