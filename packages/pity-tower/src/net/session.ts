import type { XpSocket } from '@kxb/xp/host'
import { begin, HZ, obey, readGame, step, type Command, type Cue, type Game, type Side } from '../sim'
import { elect } from './election'
import { listen } from './listen'
import { ASK, BEAT, EVERYBODY, HELLO, print, WHOLE, type Beat, type Deed, type Start } from './wire'
import { seatEverybody, sit } from './chairs'

/**
 * One night, being played: by one person, or by two on two machines.
 *
 * Nobody sends positions. Both machines hold the whole night and take the same
 * steps, and since a step has no luck in it that is not in the game itself, all
 * that has to travel is *who did what on which step*. One of them keeps the
 * clock: it carries out commands as they come and says so in a beat a few times
 * a second, and the other plays along a beat behind.
 *
 * Every five seconds a beat carries a fingerprint of the night. If the other
 * machine's is different it asks for the whole thing, which is also how
 * somebody who has just walked in gets it. If the keeper falls silent the other
 * takes the clock over from where they both were - see ./election.
 */

const BEAT_EVERY = 0.2
const HELLO_EVERY = 1.2
export const SILENT = 4.5
const CHECK_EVERY = 5 * HZ
/** The most steps one call may take: a slept tab catches up in slices, not in one frozen second. */
const MOST = 40

export type Person = { id: string; name: string }
export type Peer = { name: string; keeping: boolean; settled: boolean; night: number; tick: number; heardAt: number }

export type Session = {
  me: Person
  socket: XpSocket | null
  /** The night, or null while everybody is still looking at the cover. */
  game: Game | null
  /** Which one it is since the room opened. Zero is none yet. */
  night: number
  paused: boolean
  speed: number
  keeping: boolean
  settled: boolean
  peers: Map<string, Peer>
  /** Seconds since this was opened, by the frames it was given. */
  clock: number
  owed: number
  /** The last beat sent, and the last one heard. */
  n: number
  heard: number
  /** Whose beats we are following. */
  keeper: string
  settleAt: number
  beats: Beat[]
  deeds: Deed[]
  checks: Map<number, number>
  check: [number, number] | null
  sayAt: number
  helloAt: number
  askAt: number
  /** Asked for the whole night, and not had it yet. */
  waiting: boolean
  cues: Cue[]
  off: (() => void)[]
}

export const SETTLE = 1.6

export function openSession(me: Person, socket: XpSocket | null = null): Session {
  const alone = socket === null
  const session: Session = {
    me, socket, game: null, night: 0, paused: false, speed: 1, keeping: alone, settled: alone, peers: new Map(),
    clock: 0, owed: 0, n: 0, heard: 0, keeper: '', settleAt: SETTLE, beats: [], deeds: [], checks: new Map(), check: null,
    sayAt: 0, helloAt: 0, askAt: 0, waiting: false, cues: [], off: [],
  }
  if (socket) session.off = listen(session, socket)
  return session
}

export function closeSession(session: Session): void {
  for (const off of session.off) off()
  session.off = []
  session.socket?.leave()
  session.socket = null
}

export const here = (session: Session): [string, Peer][] => [...session.peers].filter(([, one]) => session.clock - one.heardAt < SILENT)
/** Which side I am playing, or null when both chairs are somebody else's. */
export function mySide(session: Session): Side | null {
  const side = session.game?.chairs.findIndex((one) => one.person === session.me.id) ?? -1
  return side === 0 || side === 1 ? side : null
}

/** A new night, for everybody in the room. Whoever asked gets the side they wanted. */
export function start(session: Session, wish: Start, who: Person = session.me): void {
  if (!session.keeping) {
    session.socket?.send(ASK, { from: session.me.id, start: wish })
    return
  }
  const others = [session.me, ...here(session).map(([id, { name }]) => ({ id, name }))].filter((one) => one.id !== who.id)
  const other = others.sort((a, b) => (a.id < b.id ? -1 : 1))[0]
  const mine = { person: who.id, name: who.name }
  const theirs = other ? { person: other.id, name: other.name } : null
  const [builder, sender] = wish.side === 0 ? [mine, theirs] : [theirs, mine]
  session.game = begin({ seed: wish.seed, level: wish.level, builder, sender })
  session.night += 1
  session.paused = false
  session.owed = 0
  session.deeds = []
  session.checks.clear()
  session.check = null
  tellWhole(session, EVERYBODY)
}

/** Do something. Answers with why not, or null; when the other machine keeps the clock, null means it was sent. */
export function command(session: Session, what: Command): string | null {
  const side = mySide(session)
  if (!session.game || side === null) return 'You are watching this one'
  if (session.keeping) return carryOut(session, side, what)
  // Tried on a copy first, so that a refusal is instant and in the right words.
  const no = obey(structuredClone(session.game), side, what, [])
  if (!no) session.socket?.send(ASK, { from: session.me.id, command: what })
  return no
}

export function carryOut(session: Session, side: Side, what: Command): string | null {
  if (!session.game) return 'Not yet'
  const no = obey(session.game, side, what, session.cues)
  if (!no && session.socket) session.deeds.push([session.game.tick, side, structuredClone(what)])
  return no
}

export function setPace(session: Session, change: { paused?: boolean; speed?: number }): void {
  if (!session.keeping) {
    session.socket?.send(ASK, { from: session.me.id, ...change })
    return
  }
  if (change.paused !== undefined) session.paused = change.paused
  if (change.speed !== undefined) session.speed = change.speed === 2 ? 2 : 1
  session.sayAt = 0
}

/** Moves the night on by this many real seconds, and returns what happened meanwhile. */
export function advance(session: Session, dt: number): Cue[] {
  session.clock += dt
  if (session.socket) elect(session, dt)
  if (session.keeping) keep(session, dt)
  else follow(session, dt)
  if (session.socket) speak(session, session.socket)
  const { cues } = session
  session.cues = []
  return cues
}

function tock(session: Session, game: Game): void {
  session.cues.push(...step(game))
  if (!session.socket || game.tick % CHECK_EVERY !== 0) return
  const mark = print(game)
  session.check = [game.tick, mark]
  session.checks.set(game.tick, mark)
  if (session.checks.size > 12) session.checks.delete(Math.min(...session.checks.keys()))
}

function keep(session: Session, dt: number): void {
  const { game } = session
  if (!game || session.paused || !session.settled) return
  if (session.socket) seatEverybody(session, game)
  session.owed = Math.min(MOST, session.owed + dt * HZ * session.speed)
  for (; session.owed >= 1; session.owed -= 1) tock(session, game)
}

function follow(session: Session, dt: number): void {
  const { game } = session
  const last = session.beats[session.beats.length - 1]
  if (!game || !last || session.waiting) return
  // A little faster when behind, so that falling behind is not for ever.
  const behind = last.tick - game.tick
  session.owed = Math.min(MOST, session.owed + dt * HZ * session.speed * (behind > 5 ? 1.6 : 1) + (behind > 40 ? 8 : 0))
  while (session.beats.length > 0) {
    const [beat] = session.beats
    while (beat.deeds.length > 0 && beat.deeds[0][0] <= game.tick) {
      const [, side, what] = beat.deeds.shift()!
      if (what.do === 'sit') sit(game, what)
      else if (side !== -1) obey(game, side, what, session.cues)
    }
    if (game.tick >= beat.tick) {
      session.speed = beat.speed
      session.paused = beat.paused
      if (beat.check && (session.checks.get(beat.check[0]) ?? beat.check[1]) !== beat.check[1]) askWhole(session)
      session.beats.shift()
      continue
    }
    if (session.owed < 1) return
    session.owed -= 1
    tock(session, game)
  }
  session.owed = Math.min(1, session.owed)
}

export function askWhole(session: Session): void {
  session.waiting = true
  session.askAt = session.clock + 2
  session.socket?.send(ASK, { from: session.me.id, whole: true })
}

/** Everything as it is now. What has been done since the last beat is already in it, so it is not said again. */
export function tellWhole(session: Session, to: string): void {
  if (!session.socket || !session.game) return
  if (to !== EVERYBODY) beatNow(session, session.socket)
  session.socket.send(WHOLE, { from: session.me.id, to, n: session.n, night: session.night, paused: session.paused, speed: session.speed, game: structuredClone(session.game) })
}

/** Takes somebody else's word for how the night stands. */
export function takeWhole(session: Session, from: string, whole: { n: number; night: number; paused: boolean; speed: number; game: unknown }): void {
  const game = readGame(structuredClone(whole.game))
  if (!game) return
  session.game = game
  session.night = whole.night
  session.paused = whole.paused
  session.speed = whole.speed
  session.waiting = false
  session.owed = 0
  session.checks.clear()
  session.keeper = from
  session.beats = session.beats.filter((beat) => beat.from === from && beat.night === whole.night && beat.n > whole.n)
  session.heard = session.beats[session.beats.length - 1]?.n ?? whole.n
}

function speak(session: Session, socket: XpSocket): void {
  if (session.clock >= session.helloAt) {
    session.helloAt = session.clock + HELLO_EVERY
    socket.send(HELLO, { from: session.me.id, name: session.me.name, keeping: session.keeping, settled: session.settled, night: session.night, tick: session.game?.tick ?? 0 })
  }
  if (!session.keeping || !session.game || session.clock < session.sayAt) return
  session.sayAt = session.clock + BEAT_EVERY
  // With nobody to tell, nothing is said. Whoever comes later is sent everything anyway.
  if (here(session).length === 0) session.deeds = []
  else beatNow(session, socket)
}

function beatNow(session: Session, socket: XpSocket): void {
  if (!session.game) return
  session.n += 1
  const beat: Beat = { from: session.me.id, n: session.n, night: session.night, tick: session.game.tick, paused: session.paused, speed: session.speed, deeds: session.deeds, check: session.check }
  session.deeds = []
  session.check = null
  socket.send(BEAT, beat)
}
