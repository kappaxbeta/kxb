import type { XpSocket } from '@kxb/xp/host'
import { botId, botName, newBrain, SKILLS, think, type Brain } from '../bots'
import {
  begin,
  DEFAULTS,
  drainCues,
  join,
  leave,
  newMatch,
  ownedHere,
  step,
  type Cue,
  type Fighter,
  type Match,
  type Settings,
  type WeaponKind,
} from '../rules'
import { growIsland } from '../world'
import { listen, speak } from './exchange'
import { isAwake, newLink, ownerOf, wind, type Link } from './link'
import { poseAt, type Replay } from './replay'

/**
 * One client's game: the match, the bots it is thinking for, and - if there is
 * anybody else - the line to them.
 *
 * Alone and together are the same code. With no socket there is no link, this
 * client owns everything, and the parts about other people never run; so
 * whatever is true of a match against bots is true of a match with friends.
 */

export type Session = {
  me: { id: string; name: string }
  match: Match
  brains: Map<string, Brain>
  link: Link | null
  /** Smoothing for every body somebody else is moving. */
  replays: Map<string, Replay>
  /** What the owner last said everybody's score was, for whoever turns up late. */
  scores: Record<string, [number, number]>
  /** Who last got each body we own, repeated in our `STATE` until it is old news. */
  lastKill: Map<string, { by: string; weapon: WeaponKind }>
  /** Whether we are on the island, rather than looking at it from the cover. */
  playing: boolean
  /** Pressed play, and still asking whoever owns the room to start. Repeated until it happens. */
  asking: boolean
  /** Alone, looking away stops the world. With other people in it, it cannot. */
  paused: boolean
  deaf: (() => void)[]
}

const TICK = 1 / 60

export function openSession(options: {
  seed: number
  me?: { id: string; name: string }
  settings?: Settings
  socket?: XpSocket
  random?: () => number
}): Session {
  const { seed, me = { id: 'me', name: 'YOU' }, settings = DEFAULTS, socket, random } = options
  const session: Session = {
    me,
    match: newMatch(growIsland(seed), { ...settings }, random),
    brains: new Map(),
    link: socket ? newLink(me.id, socket) : null,
    replays: new Map(),
    scores: {},
    lastKill: new Map(),
    playing: false,
    asking: false,
    paused: false,
    deaf: [],
  }
  if (session.link) {
    session.match.owner = false
    session.deaf = listen(session, session.link)
  } else seatBots(session)
  return session
}

export function closeSession(session: Session): void {
  for (const stop of session.deaf) stop()
  session.deaf = []
  session.link?.socket.leave()
  session.link = null
}

export const mine = (session: Session): Fighter | null => session.match.fighters.get(session.me.id) ?? null

/**
 * One frame. Returns everything that happened in it.
 *
 * `elapsed` is real time and unclamped, because the link needs to know when
 * this tab has been asleep; the match itself never steps more than a twentieth
 * of a second at once, so a hitch is a hitch and not a teleport.
 */
export function tick(session: Session, elapsed: number): Cue[] {
  const { match, link } = session
  if (link) {
    wind(link, elapsed)
    hold(session, ownerOf(link) === link.me)
  } else if (session.paused) return drainCues(match)

  if (match.owner) {
    seatBots(session)
    if (session.asking && match.phase !== 'play') begin(match)
    session.asking = false
  }
  followOthers(session)

  let left = Math.min(elapsed, 1 / 20)
  while (left > 1e-6) {
    const dt = Math.min(TICK, left)
    if (match.phase !== 'over') thinkAll(session, dt)
    step(match, dt)
    left -= dt
  }

  const cues = drainCues(match)
  if (link) speak(session, link, cues)
  return cues
}

/** Taking the room over, or giving it up. The bots change hands with it, mid-stride. */
function hold(session: Session, owner: boolean): void {
  const { match } = session
  if (match.owner === owner) return
  match.owner = owner
  for (const fighter of match.fighters.values()) {
    if (!fighter.isBot) continue
    fighter.kind = owner ? 'bot' : 'remote'
    session.replays.delete(fighter.id)
    if (owner && !fighter.alive) fighter.backAt = match.now + 1
  }
}

/** One bot for every seat no person is in. */
function seatBots(session: Session): void {
  const { match } = session
  const fighters = [...match.fighters.values()]
  const people = fighters.filter((fighter) => !fighter.isBot).length
  const want = Math.max(0, match.settings.seats - people)
  const bots = fighters.filter((fighter) => fighter.isBot)
  for (const extra of bots.slice(want)) {
    leave(match, extra.id)
    session.brains.delete(extra.id)
  }
  for (let index = 0, have = bots.length; have < want && index < 16; index += 1) {
    const id = botId(index)
    if (match.fighters.has(id)) continue
    join(match, id, botName(id), 'bot')
    have += 1
  }
}

function thinkAll(session: Session, dt: number): void {
  const { match, brains } = session
  const skill = SKILLS[match.settings.skill]
  for (const fighter of match.fighters.values()) {
    if (fighter.kind !== 'bot') continue
    let brain = brains.get(fighter.id)
    if (!brain) brains.set(fighter.id, (brain = newBrain()))
    think(match, fighter, brain, skill, dt)
  }
}

function followOthers(session: Session): void {
  const { link, match, replays } = session
  if (!link) return
  // Anybody gone quiet leaves the island. If it was a blip, they are back with their next packet.
  for (const fighter of [...match.fighters.values()]) {
    if (fighter.isBot || ownedHere(fighter) || isAwake(link, fighter.id)) continue
    leave(match, fighter.id)
    replays.delete(fighter.id)
  }
  for (const [id, replay] of replays) {
    const fighter = match.fighters.get(id)
    if (!fighter || ownedHere(fighter)) continue
    const pose = poseAt(replay, link.clock)
    if (!pose) continue
    const { yaw, pitch, ...body } = pose
    fighter.yaw = yaw
    fighter.pitch = pitch
    fighter.body.x = body.x
    fighter.body.y = body.y
    fighter.body.z = body.z
    fighter.body.vx = body.vx
    fighter.body.vy = body.vy
    fighter.body.vz = body.vz
    fighter.body.grounded = body.grounded
  }
}

/**
 * Pressing play. Into the match that is on, or - if none is - starting one.
 *
 * Anybody may press it. The owner blows the whistle; everybody else asks them
 * to, and is standing on the island by the time it goes.
 */
export function play(session: Session): void {
  const { match, me } = session
  session.playing = true
  session.paused = false
  if (!match.fighters.has(me.id)) {
    const fighter = join(match, me.id, me.name, 'self')
    // Back after a reload: the others still have us down for what we had.
    const [score, deaths] = (match.phase === 'play' && session.scores[me.id]) || [0, 0]
    fighter.score = score
    fighter.deaths = deaths
  }
  if (match.phase === 'play') return
  // Whoever owns the room by the time this is acted on may turn out to be us.
  if (match.owner) {
    seatBots(session)
    begin(match)
  } else session.asking = true
}

/** Off the island and back to the cover. A match with nobody left in it goes back to being a lobby. */
export function stepOut(session: Session): void {
  const { match } = session
  session.playing = false
  session.asking = false
  session.paused = false
  leave(match, session.me.id)
  if (session.link && match.phase === 'play') return
  match.phase = 'lobby'
  match.winner = null
}

/** A different island. The owner's to choose, and never in the middle of a match. */
export function moveTo(session: Session, seed: number): void {
  const { match } = session
  if (!match.owner || match.phase === 'play') return
  settle(match, seed)
}

/** Puts the match on another island, everybody owned here set down somewhere on it. */
export function settle(match: Match, seed: number): void {
  if (match.island.seed === seed) return
  match.island = growIsland(seed)
  match.gone = match.island.stands.map(() => 0)
  match.lobs = []
  for (const fighter of match.fighters.values()) {
    if (!ownedHere(fighter)) continue
    fighter.alive = false
    fighter.backAt = match.now
  }
}

export function choose(session: Session, change: Partial<Settings>): void {
  const { match } = session
  if (match.owner && match.phase !== 'play') match.settings = { ...match.settings, ...change }
}
