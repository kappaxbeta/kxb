import { apart, growCourse, type Course, type Random } from '../track'
import { newCar, type Car } from './car'
import type { Cue } from './cues'
import { drive, push, TOP } from './drive'
import { drawItem, type Item } from './items'
import { DEFAULTS, PACE, type Settings } from './settings'
import { LASTS, REACH, type Shot } from './shots'

/**
 * A race: the cars, the clock, and everything they can do to each other.
 *
 * One rule runs through it: a car is decided by whoever drives it. This machine
 * works out hits, boxes and laps only for cars that are `here`; the rest are
 * somebody else's to report. Alone, every car is here, so it is all the same
 * code.
 */

export type Phase = 'lobby' | 'count' | 'race' | 'over'

export type Race = {
  course: Course
  settings: Settings
  phase: Phase
  /** Goes up by one with every race, so that a late message about the last one can be told apart. */
  serial: number
  /** Seconds since the lights went green; negative before. */
  time: number
  cars: Map<string, Car>
  shots: Shot[]
  /** For each item box, the race time it comes back. */
  boxBack: number[]
  cues: Cue[]
  random: Random
  /** Whether this machine runs the room: the clock, the bots, the final whistle. */
  owner: boolean
  /** When the first car crossed the line. */
  firstHome: number | null
  shotCount: number
}

export const COUNTDOWN = 3.8
/** How long the field gets after the winner is home. */
const PATIENCE = 40
/** How long the bots get once the last person is. */
const COURTESY = 5
const BOX_BACK = 2.6
const ROLL = 1.25

export type Entry = { id: string; name: string; bot: boolean }

export const newRace = (course: Course, settings: Settings = DEFAULTS, random: Random = Math.random): Race => ({
  course,
  settings,
  phase: 'lobby',
  serial: 0,
  time: -COUNTDOWN,
  cars: new Map(),
  shots: [],
  boxBack: course.boxes.map(() => 0),
  cues: [],
  random,
  owner: true,
  firstHome: null,
  shotCount: 0,
})

/** Puts everybody on the grid and starts the lights. */
export function begin(race: Race, entries: readonly Entry[], seed = race.course.seed): void {
  race.course = growCourse(seed)
  race.phase = 'count'
  race.serial += 1
  race.time = -COUNTDOWN
  race.firstHome = null
  race.shots = []
  race.boxBack = race.course.boxes.map(() => 0)
  race.cars = new Map(entries.map((entry, slot) => [entry.id, newCar(entry.id, entry.name, slot, entry.bot)]))
  race.cues.push({ here: true, type: 'started' })
}

export function drainCues(race: Race): Cue[] {
  const { cues } = race
  race.cues = []
  return cues
}

/** First to last: whoever is home by their time, then whoever got furthest. */
export const ranked = (race: Race): Car[] =>
  [...race.cars.values()].sort((a, b) => {
    if (a.finished !== null || b.finished !== null) return (a.finished ?? Infinity) - (b.finished ?? Infinity) || a.slot - b.slot
    return b.s - a.s || a.slot - b.slot
  })

export const placeOf = (race: Race, id: string): number => ranked(race).findIndex((car) => car.id === id) + 1

export const lapOf = (race: Race, car: Car): number =>
  Math.min(race.settings.laps, Math.max(1, Math.floor(car.s / race.course.road.length) + 1))

export function step(race: Race, dt: number): void {
  if (race.phase === 'lobby') return
  const before = race.time
  race.time += dt
  if (race.phase === 'count') {
    lights(race, before)
    if (race.time < 0) return
    green(race)
  }

  const order = ranked(race)
  for (const car of order) if (car.here) turn(race, car, order, dt)
  jostle(race)
  fly(race, dt)
  if (race.phase === 'race' && race.owner) whistle(race)
}

function lights(race: Race, before: number): void {
  for (const left of [3, 2, 1]) if (before < -left && race.time >= -left) race.cues.push({ here: true, type: 'light', left })
  for (const car of race.cars.values()) {
    if (car.here && !car.auto) car.revving = car.wheel.gas ? car.revving + race.time - before : 0
  }
}

function green(race: Race): void {
  race.phase = 'race'
  race.cues.push({ here: true, type: 'go' })
  for (const car of race.cars.values()) {
    if (!car.here) continue
    // On the gas just before the lights, not leaning on it since the grid.
    const sharp = car.auto ? race.random() < 0.3 : car.revving > 0.02 && car.revving < 0.75
    if (!sharp) continue
    push(car, 1.1)
    race.cues.push({ here: true, type: 'boost', who: car.id, why: 'start' })
  }
}

/** One car's turn: drive, tow, boxes, item, line. */
function turn(race: Race, car: Car, order: readonly Car[], dt: number): void {
  const was = car.s
  drive(car, race.course, pullOf(race, car, order), dt, race.cues)
  tow(race, car, dt)
  boxes(race, car, order, dt)
  if (car.wheel.use && !car.useHeld) spend(race, car)
  car.useHeld = car.wheel.use
  line(race, car, was)
}

/**
 * How much of full speed a car gets. People always get all of it.
 *
 * A bot far ahead of the nearest person eases off, and one far behind finds a
 * little more, so there is somebody to race wherever you are.
 */
function pullOf(race: Race, car: Car, order: readonly Car[]): number {
  const pace = PACE[race.settings.pace]
  if (!car.auto) return pace.speed
  if (car.finished !== null) return pace.speed * 0.8
  const spread = 1 - ((car.slot * 7) % 6) * 0.011
  let nearest = Infinity
  for (const other of order) {
    if (other.bot || other.finished !== null) continue
    const off = car.s - other.s
    if (Math.abs(off) < Math.abs(nearest)) nearest = off
  }
  const band = Number.isFinite(nearest) ? Math.max(-0.07, Math.min(0.08, -nearest / 2200)) : 0
  return pace.speed * (pace.bots * spread + band)
}

/** Sitting in somebody's wake, and then coming out of it. */
function tow(race: Race, car: Car, dt: number): void {
  let behind = false
  if (car.speed > 30 && car.boost <= 0 && car.finished === null) {
    for (const other of race.cars.values()) {
      if (other === car) continue
      const off = other.s - car.s
      if (off > 5 && off < 24 && Math.abs(other.x - car.x) < 1.7) behind = true
    }
  }
  car.tow = behind ? car.tow + dt : Math.max(0, car.tow - dt * 2)
  if (car.tow < 1.3) return
  car.tow = 0
  push(car, 0.8)
  race.cues.push({ here: true, type: 'boost', who: car.id, why: 'tow' })
}

function boxes(race: Race, car: Car, order: readonly Car[], dt: number): void {
  const { course, boxBack, time } = race
  if (car.rolling > 0) {
    car.rolling -= dt
    if (car.rolling <= 0) {
      car.rolling = 0
      const place = order.indexOf(car)
      car.item = drawItem(race.random, order.length > 1 ? place / (order.length - 1) : 0.5)
      car.uses = car.item === 'triple' ? 3 : 1
      race.cues.push({ here: true, type: 'item', who: car.id, item: car.item })
    }
  }
  course.boxes.forEach((box, index) => {
    if (boxBack[index] > time || Math.abs(box.x - car.x) > 2) return
    if (Math.abs(apart(course.road.length, box.s, car.s)) > 2.2) return
    boxBack[index] = time + BOX_BACK
    race.cues.push({ here: true, type: 'box', who: car.id, box: index })
    if (car.item === null && car.rolling === 0 && car.finished === null) car.rolling = ROLL
  })
}

/** Somebody else opened a box. */
export function boxGone(race: Race, box: number): void {
  if (box >= 0 && box < race.boxBack.length) race.boxBack[box] = race.time + BOX_BACK
}

export function spend(race: Race, car: Car): void {
  const { item } = car
  if (!item || car.spin > 0) return
  car.uses -= 1
  if (car.uses <= 0) car.item = null
  race.cues.push({ here: true, type: 'used', who: car.id, item })
  switch (item) {
    case 'nitro':
    case 'triple':
      push(car, 1.5)
      race.cues.push({ here: true, type: 'boost', who: car.id, why: 'nitro' })
      return
    case 'shield':
      car.shield = true
      return
    case 'star':
      car.star = 6.5
      car.dazed = 0
      return
    case 'storm':
      race.cues.push({ here: true, type: 'storm', by: car.id })
      storm(race, car.id)
      return
    default:
      fire(race, car, item)
  }
}

function fire(race: Race, car: Car, kind: Extract<Item, 'pulse' | 'seeker' | 'mine'>): void {
  const order = ranked(race)
  const ahead = order[order.indexOf(car) - 1]
  const shot: Shot = {
    id: `${car.id}/${race.serial}/${(race.shotCount += 1)}`,
    kind,
    by: car.id,
    s: car.s + (kind === 'mine' ? -5 : 4),
    x: car.x,
    speed: kind === 'mine' ? 0 : Math.max(car.speed, TOP * 0.8) + (kind === 'pulse' ? 42 : 24),
    drift: kind === 'pulse' ? car.nose * 14 : 0,
    prey: kind === 'seeker' && ahead && ahead.finished === null ? ahead.id : null,
    age: 0,
  }
  race.shots.push(shot)
  race.cues.push({ here: true, type: 'shot', shot: { ...shot } })
}

/** Everybody but the one who called it. Each machine tells its own cars. */
export function storm(race: Race, by: string): void {
  for (const car of race.cars.values()) {
    if (!car.here || car.id === by || car.finished !== null || car.star > 0) continue
    if (car.shield) car.shield = false
    else car.dazed = 3.2
  }
}

/** Something hit this car. True if it felt it. */
export function strike(race: Race, car: Car, by: string, shot: string | null): boolean {
  if (car.safe > 0 || car.star > 0) return false
  const blocked = car.shield
  if (blocked) {
    car.shield = false
    car.safe = 0.8
  } else {
    car.spin = 1.15
    car.safe = 2.9
    car.boost = 0
    car.sliding = 0
    car.charge = 0
  }
  race.cues.push({ here: true, type: 'hit', who: car.id, by, shot, blocked })
  return true
}

function fly(race: Race, dt: number): void {
  const { length } = race.course.road
  const edge = race.course.width / 2 - 0.6
  race.shots = race.shots.filter((shot) => {
    shot.age += dt
    if (shot.age > LASTS[shot.kind]) return false
    if (shot.kind === 'seeker') {
      const prey = shot.prey ? race.cars.get(shot.prey) : undefined
      if (prey && prey.finished === null) {
        const off = prey.x - shot.x
        shot.x += Math.sign(off) * Math.min(Math.abs(off), (Math.abs(prey.s - shot.s) < 45 ? 11 : 5) * dt)
      }
    } else if (shot.kind === 'pulse') {
      shot.x += shot.drift * dt
      if (Math.abs(shot.x) > edge) {
        shot.x = Math.sign(shot.x) * edge
        shot.drift *= -1
      }
    }
    shot.s += shot.speed * dt
    const reach = REACH[shot.kind]
    for (const car of race.cars.values()) {
      if (!car.here || (car.id === shot.by && shot.age < 0.9)) continue
      if (Math.abs(car.x - shot.x) > reach.wide || Math.abs(apart(length, shot.s, car.s)) > reach.long) continue
      strike(race, car, shot.by, shot.id)
      return false
    }
    return true
  })
}

/** Cars are solid, a little bit. Each machine moves its own; two of its own share the push. */
function jostle(race: Race): void {
  const cars = [...race.cars.values()].filter((car) => car.known)
  for (let a = 0; a < cars.length; a += 1) {
    for (let b = a + 1; b < cars.length; b += 1) {
      const one = cars[a]
      const two = cars[b]
      if (!one.here && !two.here) continue
      const long = two.s - one.s
      const wide = two.x - one.x
      const deepLong = 3.7 - Math.abs(long)
      const deepWide = 2.05 - Math.abs(wide)
      if (deepLong <= 0 || deepWide <= 0) continue
      // Somebody in overdrive goes through people.
      if (one.star > 0 !== two.star > 0) {
        const [loud, soft] = one.star > 0 ? [one, two] : [two, one]
        if (soft.here) strike(race, soft, loud.id, null)
        continue
      }
      const share = one.here && two.here ? 0.5 : 0.6
      if (deepWide < deepLong * 0.75) {
        const side = wide >= 0 ? 1 : -1
        if (one.here) one.x -= side * deepWide * share
        if (two.here) two.x += side * deepWide * share
      } else {
        const [front, back] = long >= 0 ? [two, one] : [one, two]
        const faster = back.speed - front.speed
        if (back.here) {
          back.s -= deepLong * share
          if (faster > 0) back.speed -= faster * 0.6
        }
        if (front.here && faster > 0) front.speed += faster * 0.4
      }
    }
  }
}

function line(race: Race, car: Car, was: number): void {
  const { length } = race.course.road
  const lap = Math.floor(car.s / length)
  if (car.finished !== null || lap <= Math.floor(was / length) || lap < 1) return
  const time = race.time - car.lapAt
  const best = car.bestLap === null || time < car.bestLap
  car.lapAt = race.time
  if (best) car.bestLap = time
  if (lap < race.settings.laps) {
    race.cues.push({ here: true, type: 'lap', who: car.id, lap: lap + 1, time, best })
    return
  }
  // Two cars can cross in one step; the one further over the line was there first.
  car.finished = race.time - (car.s - race.settings.laps * length) / Math.max(1, car.speed)
  car.auto = true
  car.item = null
  car.rolling = 0
  race.cues.push({ here: true, type: 'finish', who: car.id, time: car.finished })
}

/** The owner's call: everybody home, or everybody has waited long enough. */
function whistle(race: Race): void {
  const cars = [...race.cars.values()]
  const home = cars.filter((car) => car.finished !== null)
  if (home.length === 0) return
  race.firstHome ??= race.time
  const people = cars.filter((car) => !car.bot)
  const lastPerson = people.length > 0 && people.every((car) => car.finished !== null) ? Math.max(...people.map((car) => car.finished!)) : null
  if (
    home.length === cars.length ||
    race.time > race.firstHome + PATIENCE ||
    (lastPerson !== null && race.time > lastPerson + COURTESY)
  )
    finish(race)
}

export function finish(race: Race): void {
  if (race.phase === 'over') return
  race.phase = 'over'
  race.cues.push({ here: true, type: 'over' })
}
