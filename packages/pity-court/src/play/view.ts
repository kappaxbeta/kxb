import { CRIMES, NUDGES, PARDONS, SENTENCES, type Card } from '../cases'
import { named, t } from '../german'
import { mine, type Session } from '../net'
import {
  acquitted, canPlay, casesLeft, counts, earned, excusesFor, hasPlayed, LEAST, lettersFor, mayWrite, openersFor, playing, present, ranking, tops, votesOf,
  type Court, type Phase, type Trial,
} from '../rules'

/**
 * A still copy of the court for the screens, taken a few times a second and
 * only handed on when it differs.
 *
 * It is also where secrets are kept: an exhibit has no name on it until the
 * verdict, so no screen can show one by accident.
 */
export type Someone = {
  id: string
  name: string
  me: boolean
  /** Their place in the room, which is their colour. */
  seat: number
  here: boolean
  seated: boolean
  score: number
  pitied: number
  hand: number
  /** Has done what this page asks of everybody. */
  done: boolean
  hidden: boolean
}
export type Exhibit = {
  index: number
  letter: string
  /** Null where this screen has been asked not to show it. */
  text: string | null
  mine: boolean
  votes: number
  top: boolean
  mum: boolean
  /** Only once the verdict is in. */
  by: Someone | null
}
export type View = {
  phase: Phase
  no: number
  of: number
  left: number
  me: Someone | null
  people: Someone[]
  enough: boolean
  crime: string
  evidence: string
  nudge: string
  accused: Someone | null
  exhibits: Exhibit[]
  shown: number
  /** What I have done in this case. */
  handedIn: boolean
  vote: number
  hand: { card: Card; open: boolean }[]
  /** Every card on the table, in words: who, which, and about whom. */
  plays: { by: Someone; card: Card; at: Someone | null }[]
  /** Extra time, and whose it is. */
  late: Someone[] | null
  writing: { may: boolean; letters: number; pages: number; openers: string[] }
  verdict: { free: boolean; words: string; sorry: Someone | null; gift: Card | ''; earned: Record<string, number>; seen: boolean; last: boolean } | null
  best: { text: string; name: string; crime: string; votes: number } | null
}

export function readView(session: Session, hidden: ReadonlySet<string>): View {
  const { court, me: { id }, mine: page } = session
  const { trial, phase } = court
  const people = court.people.map((one, seat): Someone => ({
    id: one.id, name: named(one.name), me: one.id === id, seat, here: one.here, seated: one.seated, score: one.score, pitied: one.pitied, hand: one.hand.length, done: done(court, one.id), hidden: hidden.has(one.id),
  }))
  const who = (of: string): Someone | null => people.find((one) => one.id === of) ?? null
  const crime = trial ? CRIMES[trial.crime] : null
  const me = mine(session)
  const closed = phase === 'verdict'
  return {
    phase,
    no: trial?.no ?? 0,
    of: (trial?.no ?? 0) + casesLeft(court),
    left: Math.max(0, Math.ceil(court.left)),
    me: who(id),
    people: phase === 'done' ? ranking(court).map((one) => who(one.id)!) : people,
    enough: present(court).length >= LEAST,
    crime: t.any(crime?.crime ?? ''),
    evidence: t.any(crime?.evidence ?? ''),
    nudge: t.any(NUDGES[(trial?.no ?? 0) % NUDGES.length]),
    accused: trial && who(trial.accused),
    // While people are still writing, that something was handed in is all there is to know.
    exhibits: trial && phase !== 'writing' && phase !== 'charge' ? exhibitsOf(trial, id, hidden, closed ? who : () => null) : [],
    shown: trial?.shown ?? 0,
    handedIn: page.texts.length > 0,
    vote: page.vote,
    hand: (me?.hand ?? []).filter((card) => !page.plays.includes(card)).map((card) => ({ card, open: canPlay(court, id, card) })),
    plays: trial?.plays.flatMap((one) => { const by = who(one.by); return by ? [{ by, card: one.card, at: who(one.at) }] : [] }) ?? [],
    late: trial?.late && phase === 'writing' ? people.filter((one) => hasPlayed(trial, one.id, 'note')) : null,
    writing: {
      may: mayWrite(court, id),
      letters: lettersFor(court, id),
      pages: page.plays.includes('twice') ? 2 : excusesFor(court, id),
      openers: page.plays.includes('lawyer') || (trial && hasPlayed(trial, id, 'lawyer')) ? openersFor(court, id).map((one) => t.any(one)) : [],
    },
    verdict: trial && closed ? verdictOf(court, trial, who, page.seen) : null,
    best: court.best && !hidden.has(court.best.by) ? { text: court.best.text, name: named(court.best.name), crime: t.any(CRIMES[court.best.crime].crime), votes: court.best.votes } : null,
  }
}

function done(court: Court, id: string): boolean {
  const { trial, phase } = court
  if (!trial) return false
  if (phase === 'writing') return trial.excuses.some((one) => one.by === id)
  if (phase === 'voting') return trial.votes.some((one) => one.by === id)
  return phase === 'verdict' && trial.seen.includes(id)
}

const LETTERS = 'ABCDEFGHIJKLMNOP'

function exhibitsOf(trial: Trial, me: string, hidden: ReadonlySet<string>, who: (id: string) => Someone | null): Exhibit[] {
  const votes = counts(trial)
  const best = tops(trial)
  return trial.excuses.map((one, index) => ({
    index,
    letter: LETTERS[index] ?? '?',
    text: hidden.has(one.by) ? null : one.text,
    mine: one.by === me,
    by: who(one.by),
    votes: votes[index],
    top: best.includes(index),
    mum: hasPlayed(trial, one.by, 'mum') && trial.excuses.findIndex((other) => other.by === one.by) === index,
  }))
}

function verdictOf(court: Court, trial: Trial, who: (id: string) => Someone | null, seen: boolean): View['verdict'] {
  const free = acquitted(trial)
  const list = free ? PARDONS : SENTENCES
  const wrote = votesOf(trial)
  return {
    free,
    words: t.any(list[trial.words % list.length]),
    sorry: who(trial.sorry),
    gift: trial.gift,
    earned: Object.fromEntries(playing(court).filter((one) => wrote.has(one.id)).map((one) => [one.id, earned(trial, one.id)])),
    seen,
    last: casesLeft(court) === 0,
  }
}

export const same = (one: View, other: View): boolean => JSON.stringify(one) === JSON.stringify(other)
