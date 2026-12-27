import { describe, expect, test } from 'bun:test'
import { memoryHost, memoryNetwork, type XpSocket } from '@kxb/xp/host'
import { ranked } from '../race'
import { seeded } from '../track'
import { closeSession, myCar, openSession, start, stepOut, tick, type Session } from './index'
import { packRow, readRace, readRow, readShot, readState } from './wire'

/** People in a room, on a transport that loses whatever it is told to. */
async function room(ids: string[], options: { drops?: (type: string) => boolean; cars?: number; laps?: number } = {}) {
  const network = memoryNetwork()
  const join = async (id: string, seed: number): Promise<Session> => {
    const host = memoryHost({ player: { id, name: id.toUpperCase() }, network })
    const real = await host.network.join('room')
    const socket: XpSocket = {
      ...real,
      send: (type, payload) => {
        // Through JSON, as it would be on a wire: nothing arrives by reference.
        if (!options.drops?.(type)) real.send(type, JSON.parse(JSON.stringify(payload)))
      },
    }
    return openSession({
      seed,
      socket,
      me: { id, name: id.toUpperCase() },
      settings: { cars: options.cars ?? 4, laps: options.laps ?? 1 },
      random: seeded(seed),
    })
  }
  const sessions: Session[] = []
  for (const [index, id] of ids.entries()) sessions.push(await join(id, 77 + index))
  const run = (seconds: number, only: Session[] = sessions) => {
    for (let t = 0; t < seconds; t += 1 / 30) for (const session of only) tick(session, 1 / 30)
  }
  return { sessions, run, join }
}

describe('two people in a room', () => {
  test('either may start it, and both are on one grid on one course with bots for the rest', async () => {
    const { sessions, run } = await room(['ann', 'bob'])
    const [ann, bob] = sessions
    run(1.6)
    expect([ann.race.owner, bob.race.owner]).toEqual([true, false])
    start(bob)
    run(1.5)
    expect(bob.race.course.seed).toBe(ann.race.course.seed)
    expect(bob.race.serial).toBe(ann.race.serial)
    for (const { race, playing } of sessions) {
      expect(playing).toBe(true)
      expect([...race.cars.keys()]).toEqual(['bot:0', 'bot:1', 'ann', 'bob'])
    }
    expect(Math.abs(ann.race.time - bob.race.time)).toBeLessThan(0.15)
  })

  test('see each other where they are, at full speed', async () => {
    const { sessions, run } = await room(['ann', 'bob'], { cars: 2 })
    const [ann, bob] = sessions
    run(1.6)
    start(ann)
    run(1)
    myCar(bob)!.wheel.gas = true
    run(8)
    const real = myCar(bob)!
    const seen = ann.race.cars.get('bob')!
    expect(real.speed).toBeGreaterThan(35)
    expect(Math.abs(seen.s - real.s)).toBeLessThan(3)
    expect(Math.abs(seen.x - real.x)).toBeLessThan(1.2)
    expect(ranked(ann.race)[0].id).toBe('bob')
    expect(ranked(bob.race)[0].id).toBe('bob')
  })

  test('hit each other, and both machines know', async () => {
    const { sessions, run } = await room(['ann', 'bob'], { cars: 2 })
    const [ann, bob] = sessions
    run(1.6)
    start(ann)
    run(6)
    Object.assign(myCar(bob)!, { s: 60, x: 0 })
    Object.assign(myCar(ann)!, { s: 30, x: 0, item: 'seeker', uses: 1 })
    run(0.5)
    myCar(ann)!.wheel.use = true
    let spun = 0
    for (let index = 0; index < 90; index += 1) {
      run(1 / 30)
      spun = Math.max(spun, ann.race.cars.get('bob')!.spin)
    }
    expect(myCar(bob)!.safe).toBeGreaterThan(0)
    expect(spun).toBeGreaterThan(0.3)
    expect(ann.race.shots).toHaveLength(0)
  })

  test('agree on the result, even when every single event is lost', async () => {
    const events = new Set(['pr:shot', 'pr:hit', 'pr:box', 'pr:storm'])
    const { sessions, run } = await room(['ann', 'bob'], { cars: 4, drops: (type) => events.has(type) })
    const [ann, bob] = sessions
    run(1.6)
    start(ann)
    run(1)
    myCar(ann)!.wheel.gas = true
    myCar(bob)!.wheel.gas = true
    run(110)
    expect([ann.race.phase, bob.race.phase]).toEqual(['over', 'over'])
    const order = (session: Session) => ranked(session.race).map((car) => [car.id, car.finished?.toFixed(2)])
    expect(order(bob)).toEqual(order(ann))
  })
})

describe('somebody leaving', () => {
  test('hands the room on, and a bot takes their wheel', async () => {
    const { sessions, run } = await room(['ann', 'bob'], { cars: 4 })
    const [ann, bob] = sessions
    run(1.6)
    start(ann)
    run(8)
    closeSession(ann)
    run(4, [bob])
    expect(bob.race.owner).toBe(true)
    const left = bob.race.cars.get('ann')!
    expect([left.here, left.auto]).toEqual([true, true])
    const before = left.s
    run(3, [bob])
    expect(left.s).toBeGreaterThan(before + 40)
  })

  test('and coming back gives them their own car where it is now', async () => {
    const { sessions, run, join } = await room(['ann', 'bob'], { cars: 3, laps: 3 })
    const [ann, bob] = sessions
    run(1.6)
    start(ann)
    run(8)
    closeSession(bob)
    run(5, [ann])
    const again = await join('bob', 5)
    run(2.5, [ann, again])
    expect(again.playing).toBe(true)
    const mine = myCar(again)!
    expect([mine.here, mine.auto]).toEqual([true, false])
    expect(mine.s).toBeGreaterThan(50)
    expect(ann.race.cars.get('bob')!.here).toBe(false)
  })

  test('to the cover does not stop the race for the others', async () => {
    const { sessions, run } = await room(['ann', 'bob'], { cars: 3 })
    const [ann, bob] = sessions
    run(1.6)
    start(ann)
    run(6)
    stepOut(ann)
    run(1.5)
    expect(bob.race.phase).toBe('race')
    expect(ann.race.cars.get('ann')!.auto).toBe(true)
    // Nobody can restart it under somebody who is still driving.
    const { serial } = ann.race
    start(ann)
    run(0.5)
    expect(bob.race.serial).toBe(serial)
  })
})

test('nonsense off the wire is nothing', () => {
  for (const bad of [null, 4, 'x', [], {}, { from: 'a' }, { from: 'a', t: Infinity, serial: 1, rows: [] }]) {
    expect(readState(bad)).toBeNull()
    expect(readRace(bad)).toBeNull()
    expect(readShot(bad)).toBeNull()
    expect(readRow(bad)).toBeNull()
  }
  const row = readRow(packRow({ ...myCar(alone())!, x: 500, speed: 9999 }))!
  expect([row.x, row.speed]).toEqual([12, 140])
})

function alone(): Session {
  const session = openSession({ seed: 1 })
  start(session)
  return session
}
