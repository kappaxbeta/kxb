import type { XpSocket } from '@kxb/xp/host'
import { freshSeed, growNight, type Night } from '../night'
import {
  begin, enter, guess, LEAST, leave, letGo, move, newHeist, paceOf, spawn, step, swap,
  type Body, type Cue, type Heist, type Job, type Thief,
} from '../rules'
import { heardFrom, isAwake, newLink, others, ownerOf, settled, wind, type Link } from './link'
import { hear, newReplay, poseAt, type Replay } from './replay'
import { ASK, HERE, NIGHT, packHeist, readAsk, readHere, readNight, round, type AskWord, type HereWord, type Mark } from './wire'

/**
 * One client's part in a heist.
 *
 * My own body is mine, and moves the moment I say so. Everything that is
 * everybody's - guards, doors, loot, the clock - is decided by one client, the
 * owner, and arrived at the same way by the others, only guessed at in between.
 * The whole heist travels, so when the owner closes the laptop the next one
 * simply goes on deciding from where they both were.
 */
export type Session = {
  me: { id: string; name: string }
  heist: Heist
  owner: boolean
  body: Body
  /** Where the stick points. */
  wish: { x: number; y: number }
  moving: boolean
  drops: number
  link: Link
  replays: Map<string, Replay>
  words: Map<string, HereWord>
  mark: Mark | null
  /** What the drawing and the noise have not been told yet. */
  cues: Cue[]
  /** What the others have not been told yet. */
  news: Cue[]
  marks: { from: string; x: number; y: number; at: number }[]
  owed: number
  /** Something outside the game blew the whistle; begin when there are enough of us. */
  begun: boolean
  random: () => number
  deaf: (() => void)[]
}

const TICK = 1 / 30
const HERE_EVERY = 1 / 8
/** With nobody to tell, or nothing: only "still here". */
const IDLE_EVERY = 0.7
const NIGHT_EVERY = 1 / 5
/** Between nights the heist stands still, and is only repeated for whoever missed it. */
const REST_EVERY = 0.7

export function openSession(options: { me: { id: string; name: string }; socket: XpSocket; seed?: number; random?: () => number }): Session {
  const { me, socket, seed = freshSeed(), random = freshSeed } = options
  const heist = newHeist(seed)
  const session: Session = {
    me, heist, owner: false, body: spawn(growNight(seed), 0), wish: { x: 0, y: 0 }, moving: false, drops: 0,
    link: newLink(me.id, socket), replays: new Map(), words: new Map(), mark: null, cues: [], news: [], marks: [], owed: 0, begun: false, random, deaf: [],
  }
  session.deaf = listen(session)
  return session
}

export function closeSession(session: Session): void {
  for (const stop of session.deaf) stop()
  session.deaf = []
  session.link.socket.leave()
}

export const nightOf = (session: Session): Night => growNight(session.heist.seed)
export const mine = (session: Session): Thief | null => session.heist.thieves.find((one) => one.id === session.me.id) ?? null

/** One frame, and everything that happened in it. */
export function advance(session: Session, elapsed: number): Cue[] {
  const { link } = session
  wind(link, elapsed)
  session.owner = ownerOf(link) === link.me
  if (session.owner) attend(session)

  walkMe(session, Math.min(elapsed, 0.1))
  session.owed = Math.min(0.25, session.owed + elapsed)
  while (session.owed >= TICK) {
    session.owed -= TICK
    if (session.owner) decide(session)
    else guess(session.heist, TICK)
  }
  followMe(session)
  speak(session)
  session.marks = session.marks.filter((one) => link.clock - one.at < 6)
  const { cues } = session
  session.cues = []
  return cues
}

function walkMe(session: Session, dt: number): void {
  const { heist, body, wish } = session
  const me = mine(session)
  session.moving = heist.phase === 'night' && me !== null && me.held < 0 && (wish.x !== 0 || wish.y !== 0)
  if (session.moving) move(body, nightOf(session), heist, wish, paceOf(heist, session.me.id), dt)
}

/** Being walked to the door is the one time somebody else moves you. Otherwise the heist is told where I am. */
function followMe(session: Session): void {
  const me = mine(session)
  if (!me) return
  const [from, to] = me.held >= 0 ? [me, session.body] : [session.body, me]
  Object.assign(to, { x: from.x, y: from.y, fx: from.fx, fy: from.fy })
}

// --- running the night ------------------------------------------------------

/** Who is here, as the owner sees it. */
function attend(session: Session): void {
  const { heist, link } = session
  const here = [session.me, ...others(link)]
  for (const thief of [...heist.thieves]) if (!here.some((one) => one.id === thief.id)) leave(heist, thief.id)
  for (const { id, name } of here) enter(heist, id, name || 'SOMEONE')
  if (session.begun && heist.phase === 'lobby' && heist.thieves.length >= LEAST) startNight(session)
}

function decide(session: Session): void {
  const { heist, link, replays, words } = session
  const cues: Cue[] = []
  for (const thief of heist.thieves) {
    if (thief.id === session.me.id) {
      if (thief.held < 0) Object.assign(thief, { x: session.body.x, y: session.body.y, fx: session.body.fx, fy: session.body.fy })
      if (thief.drops !== session.drops) letGo(heist, thief.id, cues)
      thief.drops = session.drops
      continue
    }
    const word = words.get(thief.id)
    const replay = replays.get(thief.id)
    if (!word || !replay || word.serial !== heist.serial) continue
    const pose = poseAt(replay, link.clock)
    if (pose && thief.held < 0) Object.assign(thief, { x: pose.x, y: pose.y, fx: pose.fx, fy: pose.fy })
    if (thief.drops !== word.drops) letGo(heist, thief.id, cues)
    thief.drops = word.drops
  }
  const free = heist.thieves.find((one) => one.id === session.me.id)?.held ?? -1
  step(heist, TICK, cues)
  // Taken along, or let go, by our own guard: the body goes where the heist says.
  if (free >= 0) followHeld(session)
  tell(session, cues)
}

function followHeld(session: Session): void {
  const me = mine(session)
  if (me) Object.assign(session.body, { x: me.x, y: me.y, fx: me.fx, fy: me.fy })
}

function tell(session: Session, cues: Cue[]): void {
  session.cues.push(...cues)
  session.news.push(...cues)
}

function startNight(session: Session): void {
  const { heist } = session
  if (heist.phase === 'night' || heist.thieves.length < LEAST) return
  const cues: Cue[] = []
  // The first night is the one on the cover; after that, never the same twice.
  begin(heist, heist.serial === 0 ? heist.seed : session.random(), cues)
  followHeld(session)
  for (const replay of session.replays.values()) replay.samples.length = 0
  tell(session, cues)
  session.link.nightAt = 0
}

// --- what the buttons do ----------------------------------------------------

export function start(session: Session): void {
  if (session.owner) startNight(session)
  else session.link.socket.send(ASK, { from: session.me.id, start: true } satisfies AskWord)
}

export function takeJob(session: Session, job: Job): void {
  if (session.owner) changeJob(session, session.me.id, job)
  else session.link.socket.send(ASK, { from: session.me.id, job } satisfies AskWord)
}

function changeJob(session: Session, id: string, job: Job): void {
  const { heist } = session
  const thief = heist.thieves.find((one) => one.id === id)
  if (thief && heist.phase !== 'night') swap(heist.thieves, thief, job)
}

export function putItDown(session: Session): void {
  session.drops += 1
}

/** Eyes points at the floor, and everybody sees where. */
export function point(session: Session, x: number, y: number): void {
  if (session.heist.phase !== 'night' || !mine(session)?.jobs.includes('eyes')) return
  session.mark = { n: (session.mark?.n ?? 0) + 1, x: round(x), y: round(y) }
  session.marks.push({ from: session.me.id, x, y, at: session.link.clock })
  session.link.hereAt = 0
}

// --- the wire ---------------------------------------------------------------

/**
 * Every message is copied to everybody else in the room, so four people talking
 * eight times a second is a hundred and thirty a second at the server. Nobody
 * repeats themselves, then: a body is worth eight a second while it walks, and
 * one the moment it starts, stops or does something.
 */
function speak(session: Session): void {
  const { link, heist, body } = session
  const company = others(link).length > 0
  const said = `${session.moving} ${session.drops} ${session.mark?.n ?? 0} ${heist.serial} ${settled(link)}`
  if (link.clock >= link.hereAt || (company && said !== link.said)) {
    link.said = said
    link.hereAt = link.clock + (company && session.moving ? HERE_EVERY : IDLE_EVERY)
    link.socket.send(HERE, {
      from: link.me,
      name: session.me.name,
      t: round(link.clock),
      settled: settled(link),
      serial: heist.serial,
      pose: { x: round(body.x), y: round(body.y), fx: round(body.fx), fy: round(body.fy), moving: session.moving },
      drops: session.drops,
      mark: session.mark,
    } satisfies HereWord)
  }
  if (!session.owner || !company) {
    session.news = []
    return
  }
  const stands = heist.phase === 'night' ? '' : `${heist.phase} ${heist.serial} ${heist.thieves.map((one) => one.id + one.jobs.join()).join()}`
  if (link.clock < link.nightAt && stands === link.stands) return
  link.stands = stands
  link.nightAt = link.clock + (heist.phase === 'night' ? NIGHT_EVERY : REST_EVERY)
  link.socket.send(NIGHT, { from: link.me, heist: packHeist(heist), cues: session.news })
  session.news = []
}

function listen(session: Session): (() => void)[] {
  const { link } = session
  const { socket } = link
  return [
    socket.on(HERE, (raw) => {
      const word = readHere(raw)
      if (!word || word.from === link.me) return
      const last = session.words.get(word.from)
      if (!isAwake(link, word.from)) link.hereAt = 0
      heardFrom(link, word)
      session.words.set(word.from, word)
      if (word.mark && last && word.mark.n !== last.mark?.n) session.marks.push({ from: word.from, x: word.mark.x, y: word.mark.y, at: link.clock })
      if (last && last.serial !== word.serial) session.replays.delete(word.from)
      let replay = session.replays.get(word.from)
      if (!replay) session.replays.set(word.from, (replay = newReplay()))
      hear(replay, word.t, link.clock, word.pose)
    }),
    socket.on(NIGHT, (raw) => {
      const word = readNight(raw)
      if (!word || word.from === link.me || session.owner) return
      const owner = ownerOf(link)
      if (owner !== null && owner !== word.from) return
      link.told = true
      const fresh = session.heist.serial !== word.heist.serial
      session.heist = word.heist
      session.cues.push(...word.cues)
      // A new night puts everybody back on the mat, and so does walking into one.
      if (fresh) followHeld(session)
      else if ((mine(session)?.held ?? -1) >= 0 || word.cues.some((cue) => cue.type === 'freed' && cue.who === link.me)) followHeld(session)
    }),
    socket.on(ASK, (raw) => {
      const word = readAsk(raw)
      if (!word || !session.owner) return
      if (word.job) changeJob(session, word.from, word.job)
      if (word.start) startNight(session)
    }),
    socket.onPeers((peers) => {
      // Presence is slower than silence to notice somebody gone, but it is certain.
      const here = new Set(peers.map((peer) => peer.id))
      for (const id of [...link.peers.keys()]) {
        if (here.has(id) || isAwake(link, id)) continue
        link.peers.delete(id)
        session.replays.delete(id)
        session.words.delete(id)
      }
    }),
  ]
}

/** Where everybody is to be drawn: me where I am, the others smoothed, and anybody being walked out where their guard is. */
export function poseOf(session: Session, thief: Thief): Body & { moving: boolean } {
  if (thief.held >= 0) return { ...thief, moving: true }
  if (thief.id === session.me.id) return { ...session.body, moving: session.moving }
  const replay = session.replays.get(thief.id)
  const word = session.words.get(thief.id)
  const pose = replay && word?.serial === session.heist.serial ? poseAt(replay, session.link.clock) : null
  return pose ?? { x: thief.x, y: thief.y, fx: thief.fx, fy: thief.fy, moving: false }
}
