import type { XpSocket } from '@kxb/xp/host'
import type { Card } from '../cases'
import {
  adjourn, begin, between, canPlay, clean, enter, excusesFor, handIn, hasPlayed, leave, LEAST, lettersFor, newCourt, personOf, play, present, step, vote,
  type Court, type Person,
} from '../rules'
import { heardFrom, isAwake, newLink, others, ownerOf, settled, wind, type Link } from './link'
import { ASK, COURT, HERE, readAsk, readCourtWord, readHere, type AskWord, type CourtWord, type Doings, type HereWord } from './wire'

/**
 * One client's part in the court.
 *
 * What I do is mine, and I keep saying it until the court has it. The court is
 * everybody's, and one client, the owner, decides it; the others only count
 * the clock down in between. The whole court travels, so when the owner closes
 * the laptop the next one goes on from where they both were.
 */
export type Session = {
  me: { id: string; name: string }
  court: Court
  owner: boolean
  link: Link
  mine: Doings
  words: Map<string, HereWord>
  /** Something outside the game blew the whistle; begin when there are enough of us. */
  begun: boolean
  deaf: (() => void)[]
}

/** With nothing new to say: only "still here". */
const IDLE_EVERY = 0.8
/** While something I did is not in the court yet. */
const AGAIN_EVERY = 0.5
const COURT_EVERY = 1

/** The page I have in this case: empty, or what the court already has of me, for somebody who reloaded in the middle. */
const pageFor = (court: Court, id: string): Doings => ({
  serial: court.serial,
  no: court.trial?.no ?? 0,
  texts: court.trial?.excuses.filter((one) => one.by === id).map((one) => one.text) ?? [],
  vote: court.trial?.votes.find((one) => one.by === id)?.for ?? -1,
  plays: [],
  seen: false,
})

export function openSession({ me, socket, seed }: { me: { id: string; name: string }; socket: XpSocket; seed: number }): Session {
  const court = newCourt(seed)
  const session: Session = { me, court, owner: false, link: newLink(me.id, socket), mine: pageFor(court, me.id), words: new Map(), begun: false, deaf: [] }
  session.deaf = listen(session)
  return session
}

export function closeSession(session: Session): void {
  for (const stop of session.deaf) stop()
  session.deaf = []
  session.link.socket.leave()
}

export const mine = (session: Session): Person | null => personOf(session.court, session.me.id)

export function advance(session: Session, elapsed: number): void {
  const { link, court } = session
  wind(link, elapsed)
  session.owner = ownerOf(link) === link.me
  if (session.owner) {
    attend(session)
    // Asleep is not playing: a laptop that was shut for an hour does not get to end six cases at once.
    step(court, Math.min(elapsed, 1.5))
  } else if (!between(court)) court.left -= elapsed
  freshPage(session)
  speak(session)
}

/** A new case is a clean page, whatever was on the last one. */
function freshPage(session: Session): void {
  const { court, mine: page } = session
  if (page.serial !== court.serial || page.no !== (court.trial?.no ?? 0)) session.mine = pageFor(court, session.me.id)
}

// --- running it -------------------------------------------------------------

/** Who is here and what they have done, as the owner sees it. */
function attend(session: Session): void {
  const { court, link } = session
  const here = [session.me, ...others(link)]
  for (const person of present(court)) if (!here.some((one) => one.id === person.id)) leave(court, person.id)
  for (const { id, name } of here) enter(court, id, name || 'SOMEBODY')
  if (session.begun && court.phase === 'lobby' && present(court).length >= LEAST && begin(court)) session.begun = false
  freshPage(session)
  take(court, session.me.id, session.mine)
  for (const [id, word] of session.words) if (word.doings) take(court, id, word.doings)
}

/** Writes one person's doings into the court. Saying the same thing twice changes nothing. */
function take(court: Court, id: string, doings: Doings): void {
  const { trial } = court
  if (!trial || doings.serial !== court.serial || doings.no !== trial.no) return
  // Cards first: a second opinion is what makes room for the second excuse.
  for (const card of doings.plays) play(court, id, card)
  if (doings.texts.length > 0 || court.phase === 'writing') handIn(court, id, doings.texts)
  if (doings.vote >= 0) vote(court, id, doings.vote)
  if (doings.seen && court.phase === 'verdict' && !trial.seen.includes(id) && personOf(court, id)) trial.seen.push(id)
}

/** Whether the court shows everything I have done in this case. */
function landed({ court, mine: page, me }: Session): boolean {
  const { trial } = court
  if (!trial || page.no !== trial.no) return true
  if (page.plays.some((card) => !hasPlayed(trial, me.id, card))) return false
  if (court.phase === 'writing') {
    const wanted = page.texts.slice(0, excusesFor(court, me.id)).map((one) => clean(one, lettersFor(court, me.id))).filter(Boolean)
    return JSON.stringify(wanted) === JSON.stringify(trial.excuses.filter((one) => one.by === me.id).map((one) => one.text))
  }
  if (court.phase === 'voting') return page.vote < 0 || trial.votes.some((one) => one.by === me.id && one.for === page.vote)
  return court.phase !== 'verdict' || !page.seen || trial.seen.includes(me.id)
}

// --- what the buttons do ----------------------------------------------------

export function start(session: Session): void {
  ask(session, 'begin')
}
export function giveUp(session: Session): void {
  ask(session, 'adjourn')
}
function ask(session: Session, what: AskWord['ask']): void {
  if (session.owner) answer(session, what)
  else session.link.socket.send(ASK, { from: session.me.id, ask: what } satisfies AskWord)
}
function answer({ court }: Session, what: AskWord['ask']): void {
  if (what === 'begin') begin(court)
  else adjourn(court)
}

/** Hands in what is on the page; an empty list takes it back. */
export function say(session: Session, texts: string[]): void {
  freshPage(session)
  session.mine.texts = texts
}
export function choose(session: Session, excuse: number): void {
  freshPage(session)
  session.mine.vote = excuse
}
export function playCard(session: Session, card: Card): boolean {
  freshPage(session)
  if (session.mine.plays.includes(card) || !canPlay(session.court, session.me.id, card)) return false
  session.mine.plays.push(card)
  return true
}
export function goOn(session: Session): void {
  freshPage(session)
  session.mine.seen = true
}

// --- the wire ---------------------------------------------------------------

/**
 * Every message is copied to everybody else in the room, so eight people are
 * told eight times over. Nothing is said twice without a reason, then: at once
 * when it is new, twice a second until it has landed, and otherwise just often
 * enough to be known to be there.
 */
function speak(session: Session): void {
  const { link, court } = session
  const doings = session.mine.no > 0 ? session.mine : null
  const waiting = !landed(session)
  const said = `${settled(link)} ${JSON.stringify(doings)}`
  if (link.clock >= link.hereAt || said !== link.said) {
    link.said = said
    link.hereAt = link.clock + (waiting ? AGAIN_EVERY : IDLE_EVERY)
    link.socket.send(HERE, { from: link.me, name: session.me.name, settled: settled(link), doings } satisfies HereWord)
  }
  if (!session.owner || others(link).length === 0) return
  const stands = JSON.stringify({ ...court, left: 0, quiet: 0, rng: 0 })
  // Reading moves on by the clock alone, and that is in `shown`.
  if (link.clock < link.courtAt && stands === link.stands) return
  link.stands = stands
  link.courtAt = link.clock + COURT_EVERY
  link.socket.send(COURT, { from: link.me, court } satisfies CourtWord)
}

function listen(session: Session): (() => void)[] {
  const { link } = session
  const { socket } = link
  return [
    socket.on(HERE, (raw) => {
      const word = readHere(raw)
      if (!word || word.from === link.me) return
      // Somebody new gets an answer now, not at the next "still here".
      if (!isAwake(link, word.from)) {
        link.hereAt = 0
        link.courtAt = 0
      }
      heardFrom(link, word)
      session.words.set(word.from, word)
    }),
    socket.on(COURT, (raw) => {
      const word = readCourtWord(raw)
      if (!word || word.from === link.me || session.owner) return
      const owner = ownerOf(link)
      if (owner !== null && owner !== word.from) return
      link.told = true
      session.court = word.court
      freshPage(session)
    }),
    socket.on(ASK, (raw) => {
      const word = readAsk(raw)
      if (word && session.owner && personOf(session.court, word.from)) answer(session, word.ask)
    }),
    socket.onPeers((peers) => {
      // Presence is slower than silence to notice somebody gone, but it is certain.
      const here = new Set(peers.map((peer) => peer.id))
      for (const id of [...link.peers.keys()]) {
        if (here.has(id) || isAwake(link, id)) continue
        link.peers.delete(id)
        session.words.delete(id)
      }
    }),
  ]
}
