import type { XpSocket } from '@kxb/xp/host'
import { HZ, obey, step, type Command, type Cue, type Game } from '../sim'
import { readGame } from '../sim/read'
import { squeeze, unsqueeze } from './squeeze'
import { ASK, BEAT, HELLO, print, readAsk, readBeat, readHello, readWhole, WHOLE, type Beat, type Chair, type Deed } from './wire'

/**
 * One war, being played: by one person, or by two on two machines.
 *
 * Nobody sends positions. Both machines hold the whole war and take the same
 * steps, and since a step has no luck in it that is not in the war itself,
 * all that has to travel is *who did what on which step*. One of them keeps the
 * clock: it carries out commands as they come, says so in a beat a few times a
 * second, and the other one plays along a beat behind.
 *
 * Every five seconds the beat carries a fingerprint of the war. If the other
 * machine's is different it asks for the whole thing, which is also how
 * somebody who has just walked in gets it. If the keeper falls silent the other
 * takes the clock over, from exactly where they both were.
 */

const BEAT_EVERY = 0.2
const HELLO_EVERY = 1.2
const SETTLE = 1.6
const SILENT = 4.5
const CHECK_EVERY = 5 * HZ
/** The most steps one call may take: a slept tab catches up in slices, not in one frozen second. */
const MOST = 60

type Peer = { name: string; seat: number; keeping: boolean; heardAt: number; settled: boolean; tick: number }

export type Person = { id: string; name: string }

export type Session = {
  game: Game
  me: Person
  seat: number
  socket: XpSocket | null
  speed: number
  paused: boolean
  keeping: boolean
  settled: boolean
  peers: Map<string, Peer>
  /** The save's version this war was last written as, as far as anybody here knows. */
  version: number
  /** Raised when the other player asked for a save; whoever owns the screen lowers it. */
  wantsSave: boolean
  /** Counts whole replacements of `game`, for whoever holds on to parts of it. */
  swaps: number
  clock: number
  owed: number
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
  waiting: boolean
  cues: Cue[]
  off: (() => void)[]
}

export type SessionOptions = { game: Game; me: Person; seat?: number; socket?: XpSocket | null; version?: number }

/** Which empire a chair is for. Two people together share the first one. */
export const empireFor = (game: Game, seat: number): number => (game.mode === 'against' ? seat : 0)
export const mine = (session: Session): number => empireFor(session.game, session.seat)

export function openSession({ game, me, seat = 0, socket = null, version = 0 }: SessionOptions): Session {
  const session: Session = {
    game, me, seat, socket, version,
    speed: 1, paused: false, keeping: socket === null, settled: socket === null,
    peers: new Map(), wantsSave: false, swaps: 0,
    clock: 0, owed: 0, n: 0, heard: 0, keeper: '', settleAt: SETTLE, beats: [], deeds: [], checks: new Map(), check: null,
    sayAt: 0, helloAt: 0, askAt: 0, waiting: false, cues: [], off: [],
  }
  if (socket) session.off = listen(session, socket)
  else seatEverybody(session)
  return session
}

export function closeSession(session: Session): void {
  for (const off of session.off) off()
  session.off = []
  session.socket?.leave()
  session.socket = null
}

const here = (session: Session): Peer[] => [...session.peers.values()].filter((one) => session.clock - one.heardAt < SILENT)
export const company = (session: Session): { name: string; seat: number }[] => here(session)

/** Do something. Answers with why not, or null; when the other machine keeps the clock, null means it was sent. */
export function command(session: Session, what: Command): string | null {
  const empire = mine(session)
  if (session.keeping) return carryOut(session, empire, what)
  // Tried on a copy first, so that a refusal is instant and in the right words.
  const no = obey(structuredClone(session.game), empire, what, [])
  if (!no) session.socket?.send(ASK, { from: session.me.id, seat: session.seat, command: what })
  return no
}

function carryOut(session: Session, empire: number, what: Command): string | null {
  const no = obey(session.game, empire, what, session.cues)
  if (!no && session.socket) session.deeds.push([session.game.tick, empire, structuredClone(what)])
  return no
}

export function setPace(session: Session, change: { speed?: number; paused?: boolean }): void {
  if (!session.keeping) {
    session.socket?.send(ASK, { from: session.me.id, seat: session.seat, ...change })
    return
  }
  if (change.speed !== undefined) session.speed = Math.max(1, Math.min(4, Math.round(change.speed)))
  if (change.paused !== undefined) session.paused = change.paused
  session.sayAt = 0
}

export const askForSave = (session: Session): void => session.socket?.send(ASK, { from: session.me.id, seat: session.seat, save: true })

/** Moves the war on by this many real seconds, and returns what happened meanwhile. */
export function advance(session: Session, dt: number): Cue[] {
  session.clock += dt
  if (session.socket) election(session, dt)
  if (session.keeping) keep(session, dt)
  else follow(session, dt)
  if (session.socket) speak(session, session.socket)
  const { cues } = session
  session.cues = []
  return cues
}

function tock(session: Session): void {
  session.cues.push(...step(session.game))
  const { tick } = session.game
  if (session.socket && tick % CHECK_EVERY === 0 && (session.keeping ? here(session).length > 0 : true)) {
    const mark = print(session.game)
    session.check = [tick, mark]
    session.checks.set(tick, mark)
    if (session.checks.size > 12) session.checks.delete(Math.min(...session.checks.keys()))
  }
}

function keep(session: Session, dt: number): void {
  if (session.paused || !session.settled) return
  session.owed = Math.min(MOST, session.owed + dt * HZ * session.speed)
  while (session.owed >= 1) {
    session.owed -= 1
    tock(session)
  }
}

function follow(session: Session, dt: number): void {
  const last = session.beats[session.beats.length - 1]
  if (!last || session.waiting) return
  // A little faster when behind, so that falling behind is not for ever.
  const behind = last.tick - session.game.tick
  session.owed = Math.min(MOST, session.owed + dt * HZ * session.speed * (behind > 6 ? 1.6 : 1) + (behind > 40 ? 8 : 0))
  while (session.beats.length > 0) {
    const beat = session.beats[0]
    while (beat.deeds.length > 0 && beat.deeds[0][0] <= session.game.tick) {
      const [, empire, what] = beat.deeds.shift()!
      if (what.do === 'chair') sit(session.game, what)
      else obey(session.game, empire, what, session.cues)
    }
    if (session.game.tick >= beat.tick) {
      session.speed = beat.speed
      session.paused = beat.paused
      session.version = Math.max(session.version, beat.version)
      if (beat.check) compare(session, beat.check)
      session.beats.shift()
      continue
    }
    if (session.owed < 1) return
    session.owed -= 1
    tock(session)
  }
  session.owed = Math.min(1, session.owed)
}

function compare(session: Session, [tick, mark]: [number, number]): void {
  const ours = session.checks.get(tick)
  if (ours !== undefined && ours !== mark) askWhole(session)
}

function askWhole(session: Session): void {
  session.waiting = true
  session.askAt = session.clock + 2
  session.socket?.send(ASK, { from: session.me.id, seat: session.seat, whole: true })
}

/** Who keeps the clock. Whoever already does; failing that the lowest id among those who have listened long enough. */
function election(session: Session, dt: number): void {
  // Back from a sleep: listen before claiming anything. Somebody may have carried on.
  if (dt > SILENT) {
    session.settled = false
    session.helloAt = 0
    session.settleAt = session.clock + SETTLE
    for (const peer of session.peers.values()) peer.heardAt = session.clock
  }
  if (!session.settled) {
    if (session.clock < session.settleAt) return
    session.settled = true
  }
  const others = [...session.peers.entries()].filter(([, one]) => session.clock - one.heardAt < SILENT)
  const keeper = others.find(([, one]) => one.keeping)
  if (session.keeping) {
    if (keeper && (keeper[1].tick > session.game.tick || (keeper[1].tick === session.game.tick && keeper[0] < session.me.id))) {
      session.keeping = false
      askWhole(session)
      return
    }
    seatEverybody(session)
    return
  }
  if (keeper) {
    if (session.waiting && session.clock > session.askAt) askWhole(session)
    return
  }
  // Whoever has seen the most of the war goes first, so nobody's last ten minutes are undone by an older save.
  const { tick } = session.game
  if (others.some(([id, one]) => one.settled && (one.tick > tick || (one.tick === tick && id < session.me.id)))) return
  // Nobody has it, so it is ours, from wherever we got to.
  session.keeping = true
  session.waiting = false
  session.beats = []
  session.n = session.heard
  session.helloAt = 0
  seatEverybody(session)
}

/** The computer sits down wherever a person has got up, and gets up again when they are back. */
function seatEverybody(session: Session): void {
  const { game } = session
  const people = [{ seat: session.seat, name: session.me.name }, ...here(session)]
  for (const empire of game.empires) {
    if (!empire.person) continue
    const sitting = people.filter((one) => empireFor(game, one.seat) === empire.id)
    const away = sitting.length === 0
    const name = game.mode === 'against' ? sitting[0]?.name : undefined
    if (empire.away === away && (!name || name === empire.name)) continue
    const chair: Chair = { do: 'chair', empire: empire.id, away, ...(name ? { name } : {}) }
    sit(game, chair)
    if (session.socket) session.deeds.push([game.tick, -1, chair])
  }
}

function sit(game: Game, { empire, away, name }: Chair): void {
  const chair = game.empires[empire]
  if (!chair?.person) return
  chair.away = away === true
  if (typeof name === 'string' && name) chair.name = name.slice(0, 40)
}

function speak(session: Session, socket: XpSocket): void {
  if (session.clock >= session.helloAt) {
    session.helloAt = session.clock + HELLO_EVERY
    socket.send(HELLO, { from: session.me.id, name: session.me.name, seat: session.seat, keeping: session.keeping, tick: session.game.tick, settled: session.settled, version: session.version })
  }
  if (!session.keeping || session.clock < session.sayAt) return
  session.sayAt = session.clock + BEAT_EVERY
  if (here(session).length === 0) {
    // Nobody to tell. Whoever comes later is sent everything anyway.
    session.deeds = []
    return
  }
  session.n += 1
  const beat: Beat = { from: session.me.id, n: session.n, tick: session.game.tick, speed: session.speed, paused: session.paused, deeds: session.deeds, check: session.check, version: session.version }
  session.deeds = []
  session.check = null
  socket.send(BEAT, beat)
}

function listen(session: Session, socket: XpSocket): (() => void)[] {
  const { me } = session
  return [
    socket.on(HELLO, (raw) => {
      const hello = readHello(raw)
      if (!hello || hello.from === me.id) return
      const known = session.peers.has(hello.from)
      session.peers.set(hello.from, { ...hello, heardAt: session.clock })
      session.version = Math.max(session.version, hello.version)
      // Somebody new: say who is here at once, rather than when it is next time to.
      if (!known) session.helloAt = 0
      if (hello.keeping && !session.keeping && !session.waiting && session.swaps === 0) askWhole(session)
    }),
    socket.on(BEAT, (raw) => {
      const beat = readBeat(raw)
      if (!beat || beat.from === me.id || session.keeping) return
      const peer = session.peers.get(beat.from)
      if (peer) peer.heardAt = session.clock
      if (beat.from !== session.keeper) {
        // The clock has changed hands. Fine if this is the very next beat; otherwise we have missed something.
        session.keeper = beat.from
        if (beat.n !== session.heard + 1) session.heard = beat.n - 2
      }
      if (beat.n <= session.heard) return
      // One went missing, and with it perhaps something somebody did.
      if (beat.n !== session.heard + 1 && !session.waiting) askWhole(session)
      session.heard = beat.n
      session.beats.push(beat)
      if (session.beats.length > 200) session.beats.shift()
    }),
    socket.on(ASK, (raw) => {
      const ask = readAsk(raw)
      if (!ask || ask.from === me.id || !session.keeping) return
      if (ask.command) carryOut(session, empireFor(session.game, ask.seat), ask.command)
      if (ask.speed !== undefined || ask.paused !== undefined) setPace(session, { speed: ask.speed, paused: ask.paused })
      if (ask.save) session.wantsSave = true
      if (ask.whole) {
        // What has been done since the last beat is already in here, so it must not be said again.
        session.sayAt = 0
        const { n } = session
        session.deeds = []
        const text = JSON.stringify(session.game)
        void squeeze(text).then((packed) => socket.send(WHOLE, { from: me.id, to: ask.from, n, packed }))
      }
    }),
    socket.on(WHOLE, (raw) => {
      const whole = readWhole(raw)
      if (!whole || whole.to !== me.id || session.keeping) return
      void unsqueeze(whole.packed)
        .then((text) => {
          const game = readGame(JSON.parse(text))
          if (!game || session.keeping) return
          session.game = game
          session.swaps += 1
          session.waiting = false
          session.owed = 0
          session.checks.clear()
          session.keeper = whole.from
          session.beats = session.beats.filter((beat) => beat.from === whole.from && beat.n > whole.n)
          session.heard = session.beats[session.beats.length - 1]?.n ?? whole.n
        })
        .catch(() => {
          // Garbled on the way. `askAt` brings the next one.
        })
    }),
  ]
}
