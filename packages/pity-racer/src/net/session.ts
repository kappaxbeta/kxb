import type { XpSocket } from '@kxb/xp/host'
import { botId, botName, newBrain, think, type Brain } from '../bots'
import { begin, DEFAULTS, drainCues, MOST_CARS, newRace, step, tidy, type Car, type Cue, type Entry, type Race, type Settings } from '../race'
import { growCourse } from '../track'
import { listen, speak } from './exchange'
import { chase, type Follow } from './follow'
import { isDriving, newLink, othersHere, ownerOf, wind, type Link } from './link'

/**
 * One client's game: the race, the bots it is thinking for, and - if there is
 * anybody else - the line to them.
 *
 * Alone and together are the same code. With no socket there is no link, this
 * client owns everything, and the parts about other people never run.
 */

export type Session = {
  me: { id: string; name: string }
  race: Race
  brains: Map<string, Brain>
  link: Link | null
  follows: Map<string, Follow>
  /** At the wheel, rather than looking at it from the cover. */
  playing: boolean
  /** Pressed start, and still asking whoever owns the room. Repeated until it happens. */
  asking: { seed?: number } | null
  /** Alone, looking away stops the world. With other people in it, it cannot. */
  paused: boolean
  /** Nobody plays this one: bots going round behind a cover, for ever. */
  demo: boolean
  deaf: (() => void)[]
}

const TICK = 1 / 60

export function openSession(options: {
  seed: number
  me?: { id: string; name: string }
  settings?: Partial<Settings>
  socket?: XpSocket | null
  random?: () => number
  demo?: boolean
}): Session {
  const { seed, me = { id: 'me', name: 'YOU' }, settings = DEFAULTS, socket = null, random, demo = false } = options
  const session: Session = {
    me,
    race: newRace(growCourse(seed), tidy(settings), random),
    brains: new Map(),
    link: socket ? newLink(me.id, socket) : null,
    follows: new Map(),
    playing: false,
    asking: null,
    paused: false,
    demo,
    deaf: [],
  }
  if (session.link) {
    session.race.owner = false
    session.deaf = listen(session, session.link)
  }
  if (demo) start(session)
  return session
}

export function closeSession(session: Session): void {
  for (const stop of session.deaf) stop()
  session.deaf = []
  session.link?.socket.leave()
  session.link = null
}

export const myCar = (session: Session): Car | null => session.race.cars.get(session.me.id) ?? null

/**
 * One frame. Returns everything that happened in it.
 *
 * `elapsed` is real time and unclamped, because the link needs to know when
 * this tab has been asleep; the race never steps more than a twentieth of a
 * second at once, so a hitch is a hitch and not a teleport.
 */
export function tick(session: Session, elapsed: number): Cue[] {
  const { race, link } = session
  if (link) {
    wind(link, elapsed)
    race.owner = ownerOf(link) === link.me
    if (race.owner && session.asking) start(session, session.asking.seed)
  } else if (session.paused) return drainCues(race)
  if (session.demo && race.phase === 'over') start(session)

  seat(session)
  let left = Math.min(elapsed, 1 / 20)
  while (left > 1e-6) {
    const dt = Math.min(TICK, left)
    if (link) {
      for (const [id, follow] of session.follows) {
        const car = race.cars.get(id)
        if (car && !car.here) chase(car, follow, link.clock, dt, race.course.width / 2 - 1)
      }
    }
    if (race.phase !== 'lobby') for (const car of race.cars.values()) if (car.here && car.auto) drive(session, car)
    step(race, dt)
    left -= dt
  }

  const cues = drainCues(race)
  if (link) speak(session, link, cues)
  return cues
}

function drive(session: Session, car: Car): void {
  let brain = session.brains.get(car.id)
  if (!brain) session.brains.set(car.id, (brain = newBrain(session.race.random)))
  think(session.race, car, brain)
}

/**
 * Who drives what, decided afresh every frame.
 *
 * Mine is mine. Bots are the owner's, and so is the car of anybody who is not
 * here to drive it: a closed laptop turns into a bot in the same car, and turns
 * back when they return.
 */
function seat(session: Session): void {
  const { race, link, me } = session
  for (const car of race.cars.values()) {
    const own = car.id === me.id && session.playing
    const here = own ? car.known || race.owner : race.owner && !(link && !car.bot && isDriving(link, car.id))
    if (here && !car.here) {
      session.follows.delete(car.id)
      car.known = true
    }
    car.here = here
    if (here) car.auto = !own || car.finished !== null
  }
}

/** Whether a race could begin now: nobody is thrown off a road they are still racing on. */
export function canStart(session: Session): boolean {
  const { race, link } = session
  if (!link || race.phase === 'lobby' || race.phase === 'over') return true
  return race.phase === 'race' && [...race.cars.values()].every((car) => car.bot || car.finished !== null || !(car.id === session.me.id ? session.playing : isDriving(link, car.id)))
}

/**
 * Off to the grid, with everybody who is in the room and bots for the rest.
 *
 * Anybody may press it. The owner of the room starts the lights; everybody else
 * asks them to. Bots take the front of the grid, because overtaking is the game.
 */
export function start(session: Session, seed?: number): void {
  const { race, link, me } = session
  if (!race.owner) {
    session.asking = { seed }
    return
  }
  session.asking = null
  if (!canStart(session)) return
  const people: Entry[] = session.demo ? [] : [me, ...(link ? othersHere(link) : [])].map(({ id, name }) => ({ id, name, bot: false }))
  people.sort((a, b) => (a.id < b.id ? -1 : 1))
  const crowd = people.slice(0, MOST_CARS)
  const bots = Array.from({ length: Math.max(0, race.settings.cars - crowd.length) }, (_, index): Entry => {
    const id = botId(index)
    return { id, name: botName(id), bot: true }
  })
  session.paused = false
  session.follows.clear()
  session.brains.clear()
  begin(race, [...bots, ...crowd], seed)
  session.playing = race.cars.has(me.id)
  // Everybody was at the wheel a moment ago; their first word will say if they are not.
  seat(session)
}

/** Back to the cover. In a room the race goes on, with a bot in your seat. */
export function stepOut(session: Session): void {
  const { race } = session
  session.playing = false
  session.asking = null
  session.paused = false
  if (session.link && (race.phase === 'race' || race.phase === 'count')) return
  if (!race.owner) return
  race.phase = 'lobby'
  race.cars.clear()
  race.shots = []
}

/** A different course. The owner's to choose, and never in the middle of a race. */
export function moveTo(session: Session, seed: number): void {
  const { race } = session
  if (!race.owner || race.phase === 'count' || race.phase === 'race' || race.course.seed === seed) return
  race.phase = 'lobby'
  race.course = growCourse(seed)
  race.boxBack = race.course.boxes.map(() => 0)
  race.shots = []
  race.cars.clear()
}

export function choose(session: Session, change: Partial<Settings>): void {
  const { race } = session
  if (race.owner && race.phase !== 'count' && race.phase !== 'race') race.settings = tidy({ ...race.settings, ...change })
}
