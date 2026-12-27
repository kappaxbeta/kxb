import { describe, expect, test } from 'bun:test'
import { memoryHost, memoryNetwork, type XpSocket } from '@kxb/xp/host'
import { DAWN } from '../night'
import { onMat, type Cue } from '../rules'
import { advance, closeSession, mine, nightOf, openSession, point, poseOf, putItDown, start, takeJob, type Session } from './index'
import { packHeist, readHeist, readHere } from './wire'

/** People in a room, on a transport that loses whatever it is told to. */
async function room(ids: string[], drops: (type: string, nth: number) => boolean = () => false) {
  const network = memoryNetwork()
  const heard = new Map<Session, Cue[]>()
  const join = async (id: string): Promise<Session> => {
    const host = memoryHost({ player: { id, name: id.toUpperCase() }, network })
    const real = await host.network.join('room')
    let nth = 0
    const socket: XpSocket = {
      ...real,
      send: (type, payload) => {
        nth += 1
        // Through JSON, as it would be on a wire: nothing arrives by reference.
        if (!drops(type, nth)) real.send(type, JSON.parse(JSON.stringify(payload)))
      },
    }
    let seed = 40
    const session = openSession({ me: { id, name: id.toUpperCase() }, socket, seed: 5 + id.length, random: () => (seed += 1) })
    heard.set(session, [])
    return session
  }
  const sessions: Session[] = []
  for (const id of ids) sessions.push(await join(id))
  const run = (seconds: number, each?: () => void) => {
    for (let t = 0; t < seconds; t += 1 / 30) {
      each?.()
      for (const session of sessions) heard.get(session)!.push(...advance(session, 1 / 30))
    }
  }
  return { sessions, run, join, heard: (session: Session) => heard.get(session)! }
}

/** What has to be the same on every screen. */
const agreed = ({ heist }: Session) => ({
  serial: heist.serial, seed: heist.seed, phase: heist.phase, ending: heist.ending, bank: heist.bank, alert: heist.alert, ringing: heist.alarm >= 0,
  jobs: heist.thieves.map((one) => [one.id, one.jobs]), bags: heist.bags.map((bag) => [bag.by, bag.out]), doors: heist.doors.map((door) => door.open), minds: heist.guards.map((guard) => guard.mind),
})
const agree = (sessions: Session[]) => {
  for (const session of sessions) expect(agreed(session)).toEqual(agreed(sessions[0]))
}
const has = (sessions: Session[], job: string) => sessions.find((one) => (mine(one)!.jobs as string[]).includes(job))!
const four = ['ann', 'bob', 'cat', 'dan']

describe('four people in a room', () => {
  test('have one of them running it, and all the jobs between them', async () => {
    const { sessions, run } = await room(four)
    run(2.5)
    expect(sessions.map((one) => one.owner)).toEqual([true, false, false, false])
    expect(sessions[3].heist.thieves).toHaveLength(4)
    takeJob(sessions[3], 'eyes')
    run(0.5)
    expect(mine(sessions[3])!.jobs).toEqual(['eyes'])
    start(sessions[2])
    run(1)
    expect(sessions.every((one) => one.heist.phase === 'night')).toBe(true)
    expect(sessions.every((one) => onMat(nightOf(one), one.body))).toBe(true)
    agree(sessions)
  })

  test('see the guards and each other in the same places', async () => {
    const { sessions, run } = await room(four)
    run(2.5)
    start(sessions[0])
    run(4)
    sessions[1].wish = { x: 0, y: -1 }
    run(1.2)
    sessions[1].wish = { x: 0, y: 0 }
    run(0.8)
    for (const session of sessions) {
      const bob = poseOf(session, session.heist.thieves.find((one) => one.id === 'bob')!)
      expect(Math.hypot(bob.x - sessions[1].body.x, bob.y - sessions[1].body.y)).toBeLessThan(0.05)
      session.heist.guards.forEach((guard, index) => {
        const real = sessions[0].heist.guards[index]
        expect(Math.hypot(guard.x - real.x, guard.y - real.y)).toBeLessThan(0.4)
      })
    }
  })

  test('agree about loot, doors, a biscuit and the end, on a line that drops a third of everything', async () => {
    const { sessions, run, heard } = await room(four, (_, nth) => nth % 3 === 0)
    run(3)
    while (sessions[0].heist.phase !== 'night') {
      start(sessions[1])
      run(0.3)
    }
    run(0.5)
    const hands = has(sessions, 'hands')
    const keys = has(sessions, 'keys')
    const night = nightOf(hands)
    const door = night.plan.doors.find((one) => one.locked)!
    Object.assign(keys.body, door.tiles[0])
    Object.assign(hands.body, { x: night.loot[0].x, y: night.loot[0].y })
    // The guards are somewhere else tonight.
    for (const guard of sessions[0].heist.guards) guard.mind = 'back'
    run(3, () => sessions[0].heist.guards.forEach((guard) => Object.assign(guard, { x: 1, y: 1, fx: -1, fy: 0, mind: 'round', wait: 99 })))
    agree(sessions)
    expect(sessions[3].heist.doors[door.id].open).toBe(true)
    expect(sessions[3].heist.bags[0].by).toBe(hands.me.id)
    putItDown(hands)
    run(0.8)
    expect(sessions[3].heist.bags[0].by).toBe('')

    Object.assign(sessions[0].heist.guards[0], { x: hands.body.x - 1, y: hands.body.y, fx: 1, fy: 0, wait: 5, mind: 'round' })
    run(25)
    agree(sessions)
    const guest = sessions[3].heist.thieves.find((one) => one.biscuits > 0)!
    expect(guest).toBeDefined()
    expect(sessions[0].heist.alert).toBeGreaterThan(0)

    sessions[0].heist.left = 0.5
    run(33)
    agree(sessions)
    expect(sessions[2].heist.phase).toBe('done')
    expect(heard(sessions[0]).filter((cue) => cue.type === 'over')).toHaveLength(1)
  })

  test('go on with the same night when whoever is running it leaves', async () => {
    const { sessions, run } = await room(four)
    run(2.5)
    start(sessions[0])
    run(6)
    const [ann, ...rest] = sessions
    const before = { left: ann.heist.left, seed: ann.heist.seed, serial: ann.heist.serial }
    closeSession(sessions.shift()!)
    run(4)
    expect(rest.map((one) => one.owner)).toEqual([true, false, false])
    agree(rest)
    for (const session of rest) {
      expect(session.heist).toMatchObject({ seed: before.seed, serial: before.serial, phase: 'night' })
      expect(Math.abs(before.left - session.heist.left - 4)).toBeLessThan(0.5)
      expect(session.heist.thieves).toHaveLength(3)
    }
    expect(new Set(rest.flatMap((one) => mine(one)!.jobs)).size).toBe(3)
  })

  test('are not sent back to the lobby by a newcomer with the lowest name', async () => {
    const { sessions, run, join } = await room(['bob', 'cat'])
    run(2.5)
    start(sessions[0])
    run(5)
    sessions.push(await join('abe'))
    run(4)
    expect(sessions[2].owner).toBe(true)
    agree(sessions)
    expect(sessions[0].heist.phase).toBe('night')
    expect(sessions[0].heist.left).toBeLessThan(DAWN - 8)
    expect(sessions[0].heist.thieves).toHaveLength(3)
  })

  test('do not repeat themselves while nothing happens', async () => {
    let sent = 0
    const { sessions, run } = await room(four, () => (sent += 1) < 0)
    run(3)
    sent = 0
    run(10)
    // Four saying "still here", and one saying how the lobby stands.
    expect(sent / 10).toBeLessThan(8)
    start(sessions[0])
    run(1)
    sent = 0
    run(10)
    expect(sent / 10).toBeLessThan(12)
    expect(sessions.every((one) => one.heist.thieves.length === 4)).toBe(true)
  })

  test('and a fifth watches', async () => {
    const { sessions, run } = await room([...four, 'eve'])
    run(3)
    start(sessions[0])
    run(1)
    expect(mine(sessions[4])).toBeNull()
    expect(sessions[4].heist.thieves).toHaveLength(4)
  })
})

describe('two people', () => {
  test('one on their own cannot start, and two can', async () => {
    const { sessions, run, join } = await room(['ann'])
    run(2)
    start(sessions[0])
    run(0.5)
    expect(sessions[0].heist.phase).toBe('lobby')
    sessions.push(await join('bob'))
    run(2)
    start(sessions[1])
    run(1)
    agree(sessions)
    expect(sessions[1].heist.phase).toBe('night')
  })

  test('a mark by Eyes is seen by the other, and the next night is another one', async () => {
    const { sessions, run } = await room(['ann', 'bob'])
    run(2.5)
    start(sessions[0])
    run(1)
    const eyes = has(sessions, 'eyes')
    const other = sessions.find((one) => one !== eyes)!
    point(eyes, 10, 12)
    point(other, 3, 3)
    run(0.5)
    expect(other.marks.map((one) => [one.x, one.y])).toEqual([[10, 12]])
    const { seed } = eyes.heist
    sessions[0].heist.left = 0
    run(32)
    start(sessions[1])
    run(1)
    agree(sessions)
    expect(eyes.heist.phase).toBe('night')
    expect(eyes.heist.seed).not.toBe(seed)
  })
})

describe('the wire', () => {
  test('a whole heist is small, and survives the trip', async () => {
    const { sessions, run } = await room(four)
    run(2.5)
    start(sessions[0])
    run(3)
    const packed = packHeist(sessions[0].heist)
    expect(JSON.stringify(packed).length).toBeLessThan(4000)
    expect(readHeist(JSON.parse(JSON.stringify(packed)))).toEqual(packed)
  })

  test('nonsense is not believed', () => {
    for (const raw of [null, 3, 'x', [], {}, { from: 'a', t: NaN }, { from: 'a', t: 1, serial: 0, pose: { x: 1e9, y: 0 } }]) expect(readHere(raw)).toBeNull()
    for (const raw of [null, {}, { seed: 1 }, { ...packHeistOf(), guards: [] }, { ...packHeistOf(), seed: -4 }, { ...packHeistOf(), phase: 'party' }]) expect(readHeist(raw)).toBeNull()
  })
})

function packHeistOf() {
  return { serial: 0, seed: 5, clock: 0, left: 0, alarm: -1, alert: 0, bank: 0, leaving: 0, lonely: 0, biscuits: 0, phase: 'lobby', ending: '', thieves: [], guards: [{}], bags: [], doors: [] }
}
