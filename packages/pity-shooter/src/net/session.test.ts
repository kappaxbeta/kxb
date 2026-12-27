import { describe, expect, test } from 'bun:test'
import { memoryHost, memoryNetwork, type XpSocket } from '@kxb/xp/host'
import { hurt, ranked } from '../rules'
import { seeded } from '../world'
import { CLAIM, DIED, readClaim, readMatch, readRow, readState } from './wire'
import { closeSession, mine, openSession, play, tick, type Session } from './index'

/** People in a room, on a transport that loses whatever it is told to. */
async function room(ids: string[], options: { drops?: (type: string) => boolean; seats?: number } = {}) {
  const network = memoryNetwork()
  const join = async (id: string, seed = 77): Promise<Session> => {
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
      settings: { seats: options.seats ?? 4, skill: 'fair', time: 600, target: 99 },
      random: seeded(id.length + seed),
    })
  }
  const sessions: Session[] = []
  for (const [index, id] of ids.entries()) sessions.push(await join(id, 77 + index))
  const run = (seconds: number, only: Session[] = sessions) => {
    for (let t = 0; t < seconds; t += 1 / 30) for (const session of only) tick(session, 1 / 30)
  }
  return { sessions, run, join }
}

const board = (session: Session) => ranked(session.match).map((one) => [one.id, one.score])

describe('two people in a room', () => {
  test('agree on one owner, one island and one match', async () => {
    const { sessions, run } = await room(['ann', 'bob'])
    const [ann, bob] = sessions
    run(1.6)
    expect([ann.match.owner, bob.match.owner]).toEqual([true, false])
    run(0.5)
    expect(bob.match.island.seed).toBe(ann.match.island.seed)

    play(bob)
    run(1)
    expect(ann.match.phase).toBe('play')
    expect(bob.match.phase).toBe('play')
    play(ann)
    run(1)
    // Two people and two bots, on both screens.
    for (const session of sessions) {
      expect([...session.match.fighters.keys()].sort()).toEqual(['ann', 'bob', 'bot:0', 'bot:1'])
    }
    expect(bob.match.serial).toBe(ann.match.serial)
  })

  test('see each other where they are', async () => {
    const { sessions, run } = await room(['ann', 'bob'], { seats: 2 })
    const [ann, bob] = sessions
    run(1.6)
    play(ann)
    play(bob)
    run(1.5)
    const there = ann.match.fighters.get('bob')!.body
    const here = mine(bob)!.body
    expect(Math.hypot(there.x - here.x, there.z - here.z)).toBeLessThan(0.3)
    mine(bob)!.drive.ahead = 1
    run(1.2)
    const moved = ann.match.fighters.get('bob')!.body
    expect(Math.hypot(moved.x - mine(bob)!.body.x, moved.z - mine(bob)!.body.z)).toBeLessThan(2.5)
  })

  const duel = async (drops?: (type: string) => boolean) => {
    const made = await room(['ann', 'bob'], { seats: 2, drops })
    const [ann, bob] = made.sessions
    made.run(1.6)
    play(ann)
    play(bob)
    made.run(3)
    return { ...made, ann, bob }
  }

  test('a hit on one screen is damage on the other, and a kill is a point on both', async () => {
    const { ann, bob, run } = await duel()
    hurt(ann.match, 'bob', 'ann', 40, false, 'blaster')
    run(0.2)
    expect(mine(bob)!.health).toBe(60)
    expect(ann.match.fighters.get('bob')!.health).toBe(60)
    hurt(ann.match, 'bob', 'ann', 80, true, 'rail')
    run(0.2)
    expect(mine(bob)!.alive).toBe(false)
    run(0.5)
    expect(board(ann)).toEqual([
      ['ann', 1],
      ['bob', 0],
    ])
    expect(board(bob)).toEqual(board(ann))
    run(3)
    expect(mine(bob)!.alive).toBe(true)
    expect(ann.match.fighters.get('bob')!.alive).toBe(true)
  })

  test('a death nobody was told about is counted anyway', async () => {
    const { ann, bob, run } = await duel((type) => type === DIED)
    hurt(ann.match, 'bob', 'ann', 200, false, 'rail')
    run(0.6)
    expect(mine(bob)!.deaths).toBe(1)
    expect(board(ann)[0]).toEqual(['ann', 1])
    expect(board(bob)[0]).toEqual(['ann', 1])
  })

  test('a lost claim costs the shot and nothing else', async () => {
    const { ann, bob, run } = await duel((type) => type === CLAIM)
    hurt(ann.match, 'bob', 'ann', 200, false, 'rail')
    run(0.6)
    expect(mine(bob)!.alive).toBe(true)
    expect(board(ann)).toEqual(board(bob))
  })

  test('agree on the score after a long fight with bots in it', async () => {
    const { sessions, run } = await room(['ann', 'bob'], { seats: 6 })
    run(1.6)
    for (const session of sessions) play(session)
    run(50)
    const [ann, bob] = sessions
    expect(board(ann).reduce((sum, [, score]) => sum + Number(score), 0)).toBeGreaterThan(3)
    // The last quarter second may still be on its way.
    for (const session of sessions) for (const one of session.match.fighters.values()) one.drive.fire = false
    const scores = new Map(board(ann) as [string, number][])
    for (const [id, score] of board(bob) as [string, number][]) {
      expect(Math.abs(score - (scores.get(id) ?? -99))).toBeLessThanOrEqual(1)
    }
  })
})

describe('when the owner goes', () => {
  test('the bots and the match carry on with whoever is left', async () => {
    const { sessions, run } = await room(['ann', 'bob'], { seats: 5 })
    const [ann, bob] = sessions
    run(1.6)
    play(ann)
    play(bob)
    run(8)
    const before = { serial: bob.match.serial, left: bob.match.endsAt - bob.match.now }
    closeSession(ann)
    run(4, [bob])
    expect(bob.match.owner).toBe(true)
    expect(bob.match.phase).toBe('play')
    expect(bob.match.serial).toBe(before.serial)
    expect(bob.match.endsAt - bob.match.now).toBeCloseTo(before.left - 4, 0)
    expect(bob.match.fighters.has('ann')).toBe(false)
    const bots = [...bob.match.fighters.values()].filter((one) => one.isBot)
    expect(bots.length).toBe(4)
    expect(bots.every((bot) => bot.kind === 'bot')).toBe(true)
    const was = bots.map((bot) => ({ x: bot.body.x, z: bot.body.z }))
    run(6, [bob])
    expect(bots.some((bot, index) => Math.hypot(bot.body.x - was[index].x, bot.body.z - was[index].z) > 3)).toBe(true)
  })

  test('somebody with a lower id walking in does not restart the match', async () => {
    const { sessions, run, join } = await room(['mia'], { seats: 4 })
    const [mia] = sessions
    run(1.6)
    play(mia)
    run(10)
    const { serial } = mia.match
    const abe = await join('abe', 5)
    run(4, [mia, abe])
    expect(abe.match.owner).toBe(true)
    expect(mia.match.owner).toBe(false)
    for (const one of [mia, abe]) {
      expect(one.match.phase).toBe('play')
      expect(one.match.serial).toBe(serial)
      expect(one.match.island.seed).toBe(mia.match.island.seed)
    }
    expect(mia.match.endsAt - mia.match.now).toBeLessThan(588)
  })

  test('coming back after a reload keeps your score', async () => {
    const { sessions, run, join } = await room(['ann', 'bob'], { seats: 2 })
    const [ann, bob] = sessions
    run(1.6)
    play(ann)
    play(bob)
    run(3)
    hurt(bob.match, 'ann', 'bob', 200, false, 'rail')
    run(1)
    closeSession(bob)
    run(4, [ann])
    const again = await join('bob')
    run(2, [ann, again])
    play(again)
    // Long enough that nobody is still covered by having just arrived.
    run(2, [ann, again])
    expect(mine(again)!.score).toBe(1)
    hurt(ann.match, 'bob', 'ann', 200, false, 'rail')
    run(1, [ann, again])
    expect(mine(again)!.deaths).toBe(1)
    expect(ann.match.fighters.get('bob')!.deaths).toBe(1)
  })
})

test('a room with one person in it is nearly silent, until there are two', async () => {
  const said: string[] = []
  const { sessions, run, join } = await room(['ann'], { seats: 6, drops: (type) => (said.push(type), false) })
  const [ann] = sessions
  run(1.6)
  play(ann)
  run(10)
  // A heartbeat, and not one of the hundreds of shots the bots have fired.
  expect(new Set(said)).toEqual(new Set(['ps:state']))
  expect(said.length).toBeLessThan(20)
  const bob = await join('bob')
  run(2, [ann, bob])
  expect(bob.match.phase).toBe('play')
  expect(bob.match.serial).toBe(ann.match.serial)
  expect(bob.match.fighters.size).toBe(6)
})

test('nothing strange is believed', () => {
  for (const junk of [null, 3, 'x', [], {}, { from: 'a' }, { from: 'a', t: 'soon' }]) {
    expect(readState(junk)).toBeNull()
    expect(readMatch(junk)).toBeNull()
    expect(readClaim(junk)).toBeNull()
    expect(readRow(junk)).toBeNull()
  }
  const claim = { from: 'a', to: 'b', by: 'a', amount: 40, head: false, weapon: 'rail' }
  expect(readClaim(claim)).not.toBeNull()
  expect(readClaim({ ...claim, amount: 1e9 })).toBeNull()
  expect(readClaim({ ...claim, amount: -40 })).toBeNull()
  expect(readClaim({ ...claim, weapon: 'nuke' })).toBeNull()
})
