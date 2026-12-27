import { describe, expect, test } from 'bun:test'
import { myCar, openSession, start, tick } from '../net'
import { growCourse, seeded } from '../track'
import { drawItem, lapOf, push, ranked, strike, tidy, spend, type Cue } from './index'

const solo = (settings = {}, seed = 9000) => {
  const session = openSession({ seed, settings, random: seeded(seed) })
  start(session)
  return session
}
const run = (session: ReturnType<typeof solo>, seconds: number): Cue[] => {
  const all: Cue[] = []
  for (let t = 0; t < seconds; t += 1 / 60) all.push(...tick(session, 1 / 60))
  return all
}

describe('a race alone', () => {
  test('has six cars unless you say otherwise, and you are one of them', () => {
    expect(solo().race.cars.size).toBe(6)
    for (const cars of [1, 2, 9, 12]) expect(solo({ cars }).race.cars.size).toBe(cars)
    expect(tidy({ cars: 99 }).cars).toBe(12)
    expect(tidy({ cars: Number.NaN }).cars).toBe(6)
  })

  test('nobody moves until the lights go green, and everybody gets home', () => {
    const session = solo({ laps: 1, cars: 6 })
    const { race } = session
    const lights = run(session, 3.5)
    expect(lights.filter((cue) => cue.type === 'light')).toHaveLength(3)
    expect(Math.max(...[...race.cars.values()].map((car) => car.speed))).toBe(0)
    // Me on autopilot: whoever leaves the wheel is driven.
    session.playing = false
    const cues = run(session, 90)
    expect(race.phase).toBe('over')
    expect(cues.filter((cue) => cue.type === 'finish')).toHaveLength(6)
    const times = ranked(race).map((car) => car.finished!)
    expect(times).toEqual([...times].sort((a, b) => a - b))
  })

  test('an idle car is left behind, and the race still ends', () => {
    const session = solo({ laps: 1, cars: 3 })
    run(session, 95)
    expect(session.race.phase).toBe('over')
    expect(ranked(session.race).at(-1)?.id).toBe('me')
    expect(myCar(session)?.finished).toBeNull()
  })

  test('holding only the gas gets you round every looping, scraping the rails', () => {
    for (const seed of [9000, 31, 777]) {
      const session = solo({ laps: 1, cars: 1 }, seed)
      myCar(session)!.wheel.gas = true
      run(session, 80)
      expect(myCar(session)!.finished, String(seed)).not.toBeNull()
    }
  })

  test('counts laps', () => {
    const session = solo({ laps: 2, cars: 1 })
    const car = myCar(session)!
    run(session, 4)
    car.s = session.race.course.road.length - 5
    car.speed = 50
    expect(lapOf(session.race, car)).toBe(1)
    const cues = run(session, 0.5)
    expect(lapOf(session.race, car)).toBe(2)
    expect(cues.some((cue) => cue.type === 'lap' && cue.lap === 2)).toBe(true)
  })
})

describe('things that make you faster', () => {
  test('a booster on the road', () => {
    const session = solo({ cars: 1 })
    run(session, 4)
    const car = myCar(session)!
    const pad = session.race.course.pads[0]
    Object.assign(car, { s: pad.s - 12, x: pad.x, speed: 40, nose: 0 })
    car.wheel.gas = true
    const cues = run(session, 0.6)
    expect(cues.some((cue) => cue.type === 'boost' && cue.why === 'pad')).toBe(true)
    expect(car.speed).toBeGreaterThan(55)
  })

  test('letting go of a long slide', () => {
    const session = solo({ cars: 1 })
    run(session, 4)
    const car = myCar(session)!
    Object.assign(car, { s: 10, x: 0, speed: 48 })
    Object.assign(car.wheel, { gas: true, drift: true, steer: 1 })
    run(session, 0.1)
    expect(car.sliding).toBe(1)
    car.charge = 2
    car.wheel.drift = false
    expect(run(session, 0.05).some((cue) => cue.type === 'boost' && cue.why === 'drift')).toBe(true)
    expect(car.boost).toBeGreaterThan(1)
  })
})

describe('things that make somebody else slower', () => {
  const duel = () => {
    const session = solo({ cars: 2 })
    run(session, 4)
    const me = myCar(session)!
    const bot = [...session.race.cars.values()].find((car) => car.bot)!
    Object.assign(me, { s: 20, x: 0, speed: 30, nose: 0 })
    Object.assign(bot, { s: 45, x: 0, speed: 30, nose: 0, boost: 0, safe: 0 })
    return { session, me, bot }
  }

  test('a seeker finds the car in front', () => {
    const { session, me, bot } = duel()
    Object.assign(me, { item: 'seeker', uses: 1 })
    spend(session.race, me)
    const cues = run(session, 3)
    expect(cues.some((cue) => cue.type === 'hit' && cue.who === bot.id && cue.by === 'me')).toBe(true)
    expect(me.item).toBeNull()
  })

  test('a shield takes one, and only one', () => {
    const { session, bot } = duel()
    bot.shield = true
    strike(session.race, bot, 'me', null)
    expect([bot.shield, bot.spin]).toEqual([false, 0])
    bot.safe = 0
    strike(session.race, bot, 'me', null)
    expect(bot.spin).toBeGreaterThan(0)
  })

  test('the front gets mines, the back gets a way home', () => {
    const random = seeded(5)
    const drawn = (behind: number) => Array.from({ length: 400 }, () => drawItem(random, behind))
    const first = drawn(0)
    const last = drawn(1)
    expect(first).not.toContain('star')
    expect(first).not.toContain('storm')
    expect(last).not.toContain('mine')
    expect(last.filter((item) => item === 'triple').length).toBeGreaterThan(60)
  })
})

test('a boost never shortens the one you have', () => {
  const car = myCar(solo())!
  push(car, 1.5)
  push(car, 0.5)
  expect(car.boost).toBe(1.5)
  expect(growCourse(9000)).toBe(growCourse(9000))
})

test('nobody rolls backwards on the grid, whichever way it slopes', () => {
  for (const seed of [35, 4242, 46656]) {
    const session = solo({ cars: 1 }, seed)
    run(session, 6)
    expect(myCar(session)!.speed).toBeGreaterThanOrEqual(0)
    expect(myCar(session)!.speed).toBeLessThan(2)
  }
})
