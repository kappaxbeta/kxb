import { begin, boxGone, finish, storm, type Cue } from '../race'
import { growCourse } from '../track'
import { believe, hear } from './follow'
import { othersHere, ownerOf, settled, type Link } from './link'
import { start, type Session } from './session'
import {
  ASK,
  BOX,
  HIT,
  packRow,
  packShot,
  RACE,
  readHit,
  readRace,
  readShot,
  readState,
  SHOT,
  STATE,
  STORM,
  type RaceWord,
  type StateWord,
} from './wire'

/**
 * Saying and hearing: the race on one side, messages on the other.
 *
 * `speak` runs once a frame and turns what was decided here into messages;
 * `listen` turns other people's into the same calls the local rules make.
 * Neither decides anything. If something looks wrong only with two people in
 * it, it is in this file.
 */

const STATE_EVERY = 1 / 8
/** From the cover there is nothing to say but "still here". */
const IDLE_EVERY = 0.7
const RACE_EVERY = 0.25

export function speak(session: Session, link: Link, cues: readonly Cue[]): void {
  const { race } = session
  // Alone in the room, only "still here": Realtime is a shared budget, and there is nobody to hear the rest.
  const company = othersHere(link).length > 0
  if (company) for (const cue of cues) if (cue.here) sayCue(session, link, cue)

  const busy = company && race.phase !== 'lobby' && [...race.cars.values()].some((car) => car.here)
  if (link.clock >= link.stateAt || (busy && link.stateAt - link.clock > STATE_EVERY)) {
    link.stateAt = link.clock + (busy ? STATE_EVERY : IDLE_EVERY)
    link.socket.send(STATE, {
      from: link.me,
      name: session.me.name,
      t: Math.round(link.clock * 1000) / 1000,
      settled: settled(link),
      serial: race.serial,
      rows: busy ? [...race.cars.values()].filter((car) => car.here).map((car) => [car.id, packRow(car)]) : [],
    })
  }
  if (company && race.owner && link.clock >= link.raceAt) sayRace(session, link)
  if (session.asking && !race.owner && link.clock >= link.askAt) {
    link.askAt = link.clock + 0.8
    link.socket.send(ASK, { from: link.me, seed: session.asking.seed ?? -1 })
  }
}

function sayCue(session: Session, link: Link, cue: Cue): void {
  const { socket } = link
  switch (cue.type) {
    case 'started':
    case 'over':
      if (session.race.owner) sayRace(session, link)
      return
    case 'shot':
      socket.send(SHOT, packShot(cue.shot))
      return
    case 'hit':
      socket.send(HIT, { who: cue.who, by: cue.by, shot: cue.shot, blocked: cue.blocked })
      return
    case 'box':
      socket.send(BOX, { who: cue.who, box: cue.box })
      return
    case 'storm':
      socket.send(STORM, { by: cue.by })
      return
    case 'finish':
      // Worth not waiting for: the next drumbeat has the time in it.
      link.stateAt = link.clock
      return
  }
}

function sayRace(session: Session, link: Link): void {
  const { race } = session
  link.raceAt = link.clock + RACE_EVERY
  link.socket.send(RACE, {
    from: link.me,
    serial: race.serial,
    seed: race.course.seed,
    phase: race.phase,
    time: Math.round(race.time * 1000) / 1000,
    settings: race.settings,
    roster: [...race.cars.values()].map((car) => [car.id, car.name, car.bot ? 1 : 0]),
  })
}

export function listen(session: Session, link: Link): (() => void)[] {
  const { race } = session
  const { socket } = link
  return [
    socket.on(STATE, (raw) => {
      const word = readState(raw)
      if (word && word.from !== link.me) hearState(session, link, word)
    }),
    socket.on(RACE, (raw) => {
      const word = readRace(raw)
      if (!word || word.from === link.me || race.owner) return
      // Two people can believe they own a room for a moment. Only one of them is right.
      const owner = ownerOf(link)
      if (owner === null || owner === word.from) hearRace(session, word)
    }),
    socket.on(SHOT, (raw) => {
      const shot = readShot(raw)
      if (!shot || race.shots.some((one) => one.id === shot.id) || race.shots.length > 60) return
      race.shots.push(shot)
      race.cues.push({ here: false, type: 'shot', shot: { ...shot } })
    }),
    socket.on(HIT, (raw) => {
      const word = readHit(raw)
      if (!word) return
      if (word.shot) race.shots = race.shots.filter((shot) => shot.id !== word.shot)
      if (!race.cars.get(word.who)?.here) race.cues.push({ here: false, type: 'hit', ...word })
    }),
    socket.on(BOX, (raw) => {
      const word = raw as { who?: unknown; box?: unknown } | null
      if (typeof word?.box !== 'number' || typeof word.who !== 'string') return
      boxGone(race, word.box)
      race.cues.push({ here: false, type: 'box', who: word.who, box: word.box })
    }),
    socket.on(STORM, (raw) => {
      const by = (raw as { by?: unknown } | null)?.by
      if (typeof by !== 'string' || !race.cars.has(by)) return
      storm(race, by)
      race.cues.push({ here: false, type: 'storm', by })
    }),
    socket.on(ASK, (raw) => {
      const seed = (raw as { seed?: unknown } | null)?.seed
      if (race.owner) start(session, typeof seed === 'number' && seed >= 0 ? Math.floor(seed) : undefined)
    }),
  ]
}

function hearState(session: Session, link: Link, word: StateWord): void {
  const { race, follows } = session
  link.peers.set(word.from, {
    heardAt: link.clock,
    settled: word.settled,
    name: word.name,
    // Somebody still on the last race is not driving in this one.
    driving: word.serial === race.serial && word.rows.some((one) => one.id === word.from),
  })
  if (word.serial !== race.serial) return
  for (const { id, row } of word.rows) {
    const car = race.cars.get(id)
    if (!car) continue
    // My own car, after a reload: whoever has been minding it says where it is.
    if (car.here && car.known) continue
    // Nobody but me and the owner may speak for my car, and nobody at all for somebody else's who is here.
    if (id !== word.from && !car.bot && link.peers.get(id)?.driving && link.clock - link.peers.get(id)!.heardAt < 1) continue
    const next = hear(follows.get(id), word.t, link.clock, row)
    if (!next) continue
    follows.set(id, next)
    believe(car, row)
    if (row.finished !== null && car.finished === null) {
      car.finished = row.finished
      race.cues.push({ here: false, type: 'finish', who: id, time: row.finished })
    }
  }
}

function hearRace(session: Session, word: RaceWord): void {
  const { race } = session
  const running = word.phase === 'count' || word.phase === 'race'
  if (word.serial !== race.serial && (running || word.phase === 'over')) {
    race.settings = word.settings
    race.serial = word.serial - 1
    begin(race, word.roster, word.seed)
    session.follows.clear()
    session.asking = null
    // Walked in halfway: nobody is on the grid any more, so nothing is drawn until it is heard about.
    if (word.time > 0.5) {
      race.phase = 'race'
      for (const car of race.cars.values()) car.known = car.here = false
    }
    race.time = word.time
    session.playing = race.cars.has(session.me.id) && word.phase !== 'over'
  }
  if (word.phase === 'over') return void finish(race)
  if (word.phase === 'lobby') {
    race.phase = 'lobby'
    race.settings = word.settings
    race.serial = word.serial
    if (race.course.seed !== word.seed) {
      race.course = growCourse(word.seed)
      race.boxBack = race.course.boxes.map(() => 0)
      race.cars.clear()
    }
    return
  }
  // The clock is the owner's. A little off is eased, a lot off is a tab that was asleep.
  const off = word.time - race.time
  race.time += Math.abs(off) > 0.4 ? off : off * 0.15
}
