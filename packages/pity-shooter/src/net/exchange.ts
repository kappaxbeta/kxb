import {
  begin,
  finish,
  join,
  launch,
  leave,
  noteDeath,
  ownedHere,
  secondsLeft,
  suffer,
  take,
  type Cue,
  type Fighter,
  type Match,
} from '../rules'
import { botName } from '../bots'
import { growIsland } from '../world'
import { heardFrom, isAwake, othersHere, ownerOf, settled, type Link } from './link'
import { hear, newReplay } from './replay'
import { settle, type Session } from './session'
import {
  ASK,
  CLAIM,
  DIED,
  LOB,
  MATCH,
  packImpact,
  packRow,
  packVec,
  readClaim,
  readDied,
  readLob,
  readMatch,
  readShot,
  readState,
  readTallies,
  readTook,
  SHOT,
  STATE,
  TALLY,
  TOOK,
  type MatchWord,
  type Row,
  type StateWord,
} from './wire'

/**
 * Saying and hearing: the match on one side, messages on the other.
 *
 * `speak` runs once a frame and turns what was decided here into messages;
 * `listen` turns other people's messages into the same calls the local rules
 * make. Neither decides anything. If something about a fight looks wrong only
 * with two people in it, it is in this file.
 */

/** Every client's `STATE`; the transport's own number would do, but the replay delay is tuned to this one. */
const STATE_EVERY = 1 / 8
/** From the cover there is nothing to say but "still here". */
const IDLE_EVERY = 0.7
const MATCH_EVERY = 0.25

// --- saying -----------------------------------------------------------------

export function speak(session: Session, link: Link, cues: readonly Cue[]): void {
  const { match } = session
  // The books are kept whether or not there is anybody to read them to.
  if (match.owner && cues.some((cue) => cue.type === 'started')) session.scores = {}
  for (const cue of cues) if (cue.type === 'died') session.lastKill.set(cue.who, { by: cue.by, weapon: cue.weapon })

  // Alone in the room there is only "still here" to say, a little more than once a second. Whoever
  // walks in says so with their first packet, and hears everything from the very next frame.
  const company = othersHere(link).length > 0
  if (company) for (const cue of cues) if (cue.here) sayCue(session, link, cue)

  const busy = company && (session.playing || match.owner)
  if (link.clock >= link.stateAt || (busy && link.stateAt - link.clock > STATE_EVERY)) {
    link.stateAt = link.clock + (busy ? STATE_EVERY : IDLE_EVERY)
    sayState(session, link, busy)
  }
  if (company && match.owner && link.clock >= link.matchAt) sayMatch(session, link)
  if (session.asking && match.phase === 'play') session.asking = false
  if (session.asking && !match.owner && link.clock >= link.askAt) {
    link.askAt = link.clock + 0.8
    link.socket.send(ASK, { from: link.me })
  }
  if (link.tellTallies > 0 && link.clock >= link.tallyAt) {
    link.tellTallies -= 1
    link.tallyAt = link.clock + 1
    const rows = [...match.fighters.values()].filter(ownedHere).map((fighter) => [fighter.id, fighter.tally])
    link.socket.send(TALLY, { from: link.me, rows })
  }
}

function sayCue(session: Session, link: Link, cue: Cue): void {
  const { socket, me: from } = link
  switch (cue.type) {
    case 'shot':
      socket.send(SHOT, {
        from,
        by: cue.by,
        weapon: cue.weapon,
        at: packVec(cue.from),
        ends: cue.ends.map(packImpact),
        strong: cue.strong,
      })
      return
    case 'lob':
      socket.send(LOB, { from, by: cue.by, at: packVec(cue.from), speed: packVec(cue.speed), strong: cue.strong })
      return
    case 'claim':
      socket.send(CLAIM, {
        from,
        to: cue.to,
        by: cue.by,
        amount: Math.round(cue.amount * 10) / 10,
        head: cue.head,
        weapon: cue.weapon,
      })
      return
    case 'died':
      socket.send(DIED, { from, who: cue.who, by: cue.by, weapon: cue.weapon, head: cue.head, nth: cue.nth })
      return
    case 'took':
      socket.send(TOOK, { from, who: cue.who, stand: cue.stand })
      return
    case 'started':
      // Everybody's match starts, but only the owner's start is an announcement.
      if (session.match.owner) sayMatch(session, link)
      return
    case 'over':
      if (session.match.owner) sayMatch(session, link)
      link.tellTallies = 3
      link.tallyAt = link.clock
      return
  }
}

function rowOf(session: Session, fighter: Fighter): Row {
  const { now } = session.match
  const last = session.lastKill.get(fighter.id)
  return {
    ...fighter.body,
    yaw: fighter.yaw,
    pitch: fighter.pitch,
    health: Math.max(0, fighter.health),
    shield: fighter.shield,
    holding: fighter.holding,
    overdrive: secondsLeft(fighter, 'overdrive', now),
    haste: secondsLeft(fighter, 'haste', now),
    wings: secondsLeft(fighter, 'wings', now),
    alive: fighter.alive,
    deaths: fighter.deaths,
    pity: fighter.pity,
    killer: last?.by ?? '',
    weapon: last?.weapon ?? 'blaster',
  }
}

function sayState(session: Session, link: Link, busy: boolean): void {
  const { match, me } = session
  const self = match.fighters.get(me.id)
  const bots = [...match.fighters.values()].filter((fighter) => fighter.isBot)
  link.socket.send(STATE, {
    from: link.me,
    name: me.name,
    t: Math.round(link.clock * 1000) / 1000,
    settled: settled(link),
    body: self ? packRow(rowOf(session, self)) : null,
    ...(match.owner && busy ? { bots: bots.map((bot) => [bot.id, packRow(rowOf(session, bot))]) } : {}),
  })
}

function sayMatch(session: Session, link: Link): void {
  const { match } = session
  link.matchAt = link.clock + MATCH_EVERY
  // Kept past somebody leaving, so whoever closes the tab by accident comes back to what they had.
  const { scores } = session
  for (const fighter of match.fighters.values()) scores[fighter.id] = [fighter.score, fighter.deaths]
  link.socket.send(MATCH, {
    from: link.me,
    serial: match.serial,
    seed: match.island.seed,
    phase: match.phase,
    left: Math.max(0, match.endsAt - match.now),
    settings: match.settings,
    gone: match.gone.map((back) => Math.round(Math.max(0, back - match.now) * 10) / 10),
    scores,
    winner: match.winner,
  } satisfies MatchWord)
}

// --- hearing ----------------------------------------------------------------

export function listen(session: Session, link: Link): (() => void)[] {
  const { match } = session
  const { socket } = link
  return [
    socket.on(STATE, (raw) => {
      const word = readState(raw)
      if (word && word.from !== link.me) hearState(session, link, word)
    }),
    socket.on(MATCH, (raw) => {
      const word = readMatch(raw)
      if (word && word.from !== link.me && !match.owner) hearMatch(session, word)
    }),
    socket.on(SHOT, (raw) => {
      const word = readShot(raw)
      if (word) match.cues.push({ here: false, type: 'shot', ...word })
    }),
    socket.on(LOB, (raw) => {
      const word = readLob(raw)
      if (!word) return
      launch(match, word.by, word.at, word.speed, word.strong, false)
      match.cues.push({ here: false, type: 'lob', by: word.by, from: word.at, speed: word.speed, strong: word.strong })
    }),
    socket.on(CLAIM, (raw) => {
      const word = readClaim(raw)
      const victim = word ? match.fighters.get(word.to) : undefined
      if (!word || !victim || !ownedHere(victim)) return
      const { to, by, amount, head, weapon } = word
      match.cues.push({ here: false, type: 'hurt', to, by, amount, head, shielded: victim.shield > 0 })
      suffer(match, victim, by, amount, head, weapon)
    }),
    socket.on(DIED, (raw) => {
      const word = readDied(raw)
      if (word) hearDeath(match, word.who, word.by, word.weapon, word.head, word.nth)
    }),
    socket.on(TOOK, (raw) => {
      const word = readTook(raw)
      const stand = word ? match.island.stands[word.stand] : undefined
      if (!word || !stand) return
      take(match, stand.id)
      match.cues.push({ here: false, type: 'took', who: word.who, stand: stand.id, kind: stand.kind })
    }),
    socket.on(TALLY, (raw) => {
      for (const { id, tally } of readTallies(raw)) {
        const fighter = match.fighters.get(id)
        if (fighter && !ownedHere(fighter)) fighter.tally = tally
      }
    }),
    socket.on(ASK, () => {
      if (match.owner && match.phase !== 'play') begin(match)
    }),
    socket.onPeers((peers) => {
      // Presence is slower than silence to notice somebody gone, but it is certain.
      const here = new Set(peers.map((peer) => peer.id))
      for (const id of [...link.peers.keys()]) if (!here.has(id) && !isAwake(link, id)) forget(session, link, id)
    }),
  ]
}

function forget(session: Session, link: Link, id: string): void {
  link.peers.delete(id)
  session.replays.delete(id)
  leave(session.match, id)
}

/** News of a death. Only ever about a body that is not ours: about our own, we are the source. */
function hearDeath(match: Match, who: string, by: string, weapon: Row['weapon'], head: boolean, nth: number): void {
  const victim = match.fighters.get(who)
  if (victim && !ownedHere(victim)) noteDeath(match, who, by, weapon, head, nth, false)
}

function hearState(session: Session, link: Link, word: StateWord): void {
  const { match } = session
  heardFrom(link, word)

  if (word.body) follow(session, link, word.from, word.name || 'SOMEONE', word.t, word.body)
  else if (match.fighters.has(word.from)) leave(match, word.from)

  if (!word.bots || match.owner) return
  const owner = ownerOf(link)
  if (owner !== null && owner !== word.from) return
  const named = new Set(word.bots.map((bot) => bot.id))
  for (const fighter of [...match.fighters.values()]) if (fighter.isBot && !named.has(fighter.id)) leave(match, fighter.id)
  for (const { id, row } of word.bots) follow(session, link, id, botName(id), word.t, row)
}

function follow(session: Session, link: Link, id: string, name: string, sent: number, row: Row): void {
  const { match, replays } = session
  let fighter = match.fighters.get(id)
  if (fighter && ownedHere(fighter)) return
  if (!fighter) {
    fighter = join(match, id, name, 'remote')
    const [score] = session.scores[id] ?? [0]
    fighter.score = score
    // Deaths from before we were here are not news.
    fighter.deaths = row.deaths
    fighter.alive = row.alive
    Object.assign(fighter.body, { x: row.x, y: row.y, z: row.z })
  }
  fighter.name = name
  let replay = replays.get(id)
  if (!replay) replays.set(id, (replay = newReplay()))
  hear(replay, sent, link.clock, row)

  if (row.deaths > fighter.deaths) hearDeath(match, id, row.killer, row.weapon, false, row.deaths)
  if (row.alive && !fighter.alive) match.cues.push({ here: false, type: 'arrived', who: id, gift: null, pity: row.pity })
  fighter.alive = row.alive
  fighter.health = row.health
  fighter.shield = row.shield
  fighter.holding = row.holding
  fighter.pity = row.pity
  fighter.until.overdrive = match.now + row.overdrive
  fighter.until.haste = match.now + row.haste
  fighter.until.wings = match.now + row.wings
}

function hearMatch(session: Session, word: MatchWord): void {
  const { match } = session
  session.scores = word.scores
  match.settings = word.settings

  if (word.phase === 'play' && (match.serial !== word.serial || match.phase !== 'play')) {
    begin(match, word.seed === match.island.seed ? match.island : growIsland(word.seed))
  } else if (word.phase === 'over' && match.phase === 'play') {
    finish(match, word.winner)
  } else if (word.phase !== 'play') {
    settle(match, word.seed)
    match.phase = word.phase
    match.winner = word.winner
  }
  match.serial = word.serial
  match.endsAt = match.now + word.left
  word.gone.forEach((left, stand) => {
    if (stand < match.gone.length) match.gone[stand] = left > 0 ? match.now + left : 0
  })
  for (const fighter of match.fighters.values()) {
    const said = word.scores[fighter.id]
    // The higher of the two: ours may already count a kill the owner is about to hear of.
    if (said) fighter.score = Math.max(fighter.score, said[0])
  }
}
