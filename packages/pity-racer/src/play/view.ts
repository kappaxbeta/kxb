import { canStart, myCar, othersHere, settled, type Session } from '../net'
import { lapOf, ranked, type Item, type Phase, type Settings } from '../race'
import { spoken } from '@kxb/tongue'
import { called } from '../german'

/** The small copy of a race that React is allowed to look at, taken a dozen times a second. */

export type Standing = {
  id: string
  name: string
  slot: number
  bot: boolean
  me: boolean
  /** Seconds, once home. */
  time: number | null
  bestLap: number | null
  /** 0 to 1 round the lap, for the map. */
  round: number
}

export type View = {
  phase: Phase
  time: number
  settings: Settings
  owner: boolean
  settled: boolean
  others: string[]
  canStart: boolean
  asking: boolean
  board: Standing[]
  /** Null when there is no car of yours in this race. */
  you: null | {
    place: number
    lap: number
    lapTime: number
    speed: number
    item: Item | null
    uses: number
    rolling: boolean
    boost: number
    charge: number
    sliding: boolean
    finished: number | null
    bestLap: number | null
  }
}

export function readView(session: Session): View {
  const { race, link, me } = session
  const order = ranked(race)
  const { length } = race.course.road
  const car = myCar(session)
  return {
    phase: race.phase,
    time: Math.round(race.time * 10) / 10,
    settings: race.settings,
    owner: race.owner,
    settled: link ? settled(link) : true,
    others: link ? othersHere(link).map((one) => called(one.name)) : [],
    canStart: canStart(session),
    asking: session.asking !== null,
    board: order.map((one) => ({
      id: one.id,
      name: called(one.name),
      slot: one.slot,
      bot: one.bot,
      me: one.id === me.id,
      time: one.finished,
      bestLap: one.bestLap,
      round: Math.round(((((one.s / length) % 1) + 1) % 1) * 1000) / 1000,
    })),
    you: car && {
      place: order.indexOf(car) + 1,
      lap: lapOf(race, car),
      lapTime: Math.max(0, Math.round((race.time - car.lapAt) * 10) / 10),
      // Not the metres a second it is really doing, but what the dashboard of such a car would claim.
      speed: Math.round(car.speed * 5.4),
      item: car.item,
      uses: car.uses,
      rolling: car.rolling > 0,
      boost: Math.round(Math.min(1, car.boost / 1.5) * 20) / 20,
      charge: Math.round(Math.min(1, car.charge / 1.65) * 20) / 20,
      sliding: car.sliding !== 0,
      finished: car.finished,
      bestLap: car.bestLap,
    },
  }
}

export const same = (a: View, b: View): boolean => JSON.stringify(a) === JSON.stringify(b)

/** A decimal, with the comma German has there. */
export const comma = (decimal: string): string => (spoken() === 'de' ? decimal.replace('.', ',') : decimal)

/** 83.417 as 1:23.42. */
export function clock(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds * 100) / 100)
  const minutes = Math.floor(whole / 60)
  return `${minutes}:${comma((whole - minutes * 60).toFixed(2).padStart(5, '0'))}`
}

export const nth = (place: number): string => {
  if (spoken() === 'de') return '.'
  const tens = place % 100
  if (tens > 10 && tens < 14) return 'TH'
  return ['TH', 'ST', 'ND', 'RD'][place % 10] ?? 'TH'
}
