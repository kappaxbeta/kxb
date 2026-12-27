import { describe, expect, test } from 'bun:test'
import { memoryHost, memoryNetwork, type XpSocket } from '@kxb/xp/host'
import { personOf, type Phase } from '../rules'
import { advance, choose, closeSession, giveUp, goOn, openSession, playCard, say, start, type Session } from './index'
import { readCourt } from './read-court'
import { readAsk, readHere } from './wire'

/** People in a room, on a transport that loses whatever it is told to. */
async function room(ids: string[], drops: (type: string, nth: number) => boolean = () => false) {
  const network = memoryNetwork()
  const join = async (id: string): Promise<Session> => {
    const real = await memoryHost({ player: { id, name: id }, network }).network.join('room')
    let nth = 0
    const socket: XpSocket = {
      ...real,
      // Through JSON, as it would be on a wire: nothing arrives by reference.
      send: (type, payload) => void (drops(type, (nth += 1)) || real.send(type, JSON.parse(JSON.stringify(payload)))),
    }
    return openSession({ me: { id, name: id.toUpperCase() }, socket, seed: 5 + id.length })
  }
  const sessions: Session[] = []
  for (const id of ids) sessions.push(await join(id))
  const run = (seconds: number, each?: () => void) => {
    for (let t = 0; t < seconds; t += 0.1) {
      each?.()
      for (const session of sessions) advance(session, 0.1)
    }
  }
  const until = (phase: Phase, each?: () => void) => {
    for (let t = 0; t < 1500 && !sessions.every((one) => one.court.phase === phase); t += 1) run(0.5, each)
    expect(sessions.map((one) => one.court.phase)).toEqual(sessions.map(() => phase))
  }
  return { sessions, run, until, join }
}

/** What has to be the same on every screen. */
const agree = (sessions: Session[]) => {
  const seen = ({ court }: Session) => ({ ...court, left: 0, quiet: 0, rng: 0 })
  for (const session of sessions) expect(seen(session)).toEqual(seen(sessions[0]))
}
const four = ['ann', 'bob', 'cat', 'dan']
const placeOf = (session: Session, id: string) => session.court.trial!.excuses.findIndex((one) => one.by === id)

describe('people in a room', () => {
  test('have one of them running it, and go through a whole trial together', async () => {
    const { sessions, run, until } = await room(four)
    run(2.5)
    expect(sessions.map((one) => one.owner)).toEqual([true, false, false, false])
    start(sessions[2])
    until('writing')
    for (const one of sessions) say(one, [`${one.me.id} says no`])
    run(0.4)
    expect(sessions[3].court.trial!.excuses).toHaveLength(4)
    until('voting')
    for (const one of sessions) choose(one, placeOf(one, one.me.id === 'bob' ? 'ann' : 'bob'))
    until('verdict')
    agree(sessions)
    expect(personOf(sessions[3].court, 'bob')!.score).toBe(3)
    for (const one of sessions) goOn(one)
    run(1.6)
    expect(sessions[3].court.trial!.no).toBe(2)
    agree(sessions)
  })

  test('eight of them, to the very end', async () => {
    const { sessions, run, until } = await room(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'])
    run(2.5)
    start(sessions[7])
    run(1)
    let no = 0
    until('done', () => {
      for (const one of sessions) {
        const { trial, phase } = one.court
        no = Math.max(no, trial?.no ?? 0)
        if (phase === 'writing') say(one, [`${one.me.id} ${trial!.no}`])
        if (phase === 'voting') choose(one, (placeOf(one, one.me.id) + 1) % 8)
        if (phase === 'verdict') goOn(one)
      }
    })
    expect(no).toBe(8)
    agree(sessions)
    expect(sessions[0].court.people.reduce((sum, one) => sum + one.score, 0)).toBeGreaterThanOrEqual(64)
  })

  test('agree on a line that drops a third of everything', async () => {
    const { sessions, run, until } = await room(four, (_, nth) => nth % 3 === 0)
    run(3)
    until('charge', () => sessions[1].court.phase === 'lobby' && start(sessions[1]))
    until('writing')
    for (const one of sessions) say(one, [`${one.me.id} says no`])
    until('voting')
    for (const one of sessions) choose(one, placeOf(one, one.me.id === 'cat' ? 'dan' : 'cat'))
    until('verdict')
    agree(sessions)
    expect(sessions[1].court.trial!.votes).toHaveLength(4)
  })

  test('go on with the same case when whoever is running it leaves', async () => {
    const { sessions, run, until } = await room(four)
    run(2.5)
    start(sessions[0])
    until('writing')
    for (const one of sessions) if (one.me.id !== 'dan') say(one, [`${one.me.id} says no`])
    run(1)
    const { crime } = sessions[0].court.trial!
    closeSession(sessions.shift()!)
    run(4)
    expect(sessions.map((one) => one.owner)).toEqual([true, false, false])
    expect(sessions[0].court).toMatchObject({ phase: 'writing', trial: { no: 1, crime } })
    // What Ann wrote before she left is still read out.
    expect(sessions[2].court.trial!.excuses.map((one) => one.by).sort()).toEqual(['ann', 'bob', 'cat'])
    say(sessions[2], ['dan was last'])
    until('voting')
    agree(sessions)
    expect(personOf(sessions[1].court, 'ann')!.here).toBe(false)
  })

  test('are not sent back to the lobby by a newcomer with the lowest name, who plays from the next case', async () => {
    const { sessions, run, until, join } = await room(['bob', 'cat', 'dan'])
    run(2.5)
    start(sessions[0])
    until('writing')
    sessions.push(await join('abe'))
    run(4)
    expect(sessions[3].owner).toBe(true)
    agree(sessions)
    expect(sessions[0].court.phase).toBe('writing')
    expect(personOf(sessions[1].court, 'abe')).toMatchObject({ here: true, seated: false })
    until('verdict')
    until('charge')
    expect(personOf(sessions[1].court, 'abe')!.seated).toBe(true)
  })

  test('one of whom reloads, and finds the excuse still handed in', async () => {
    const { sessions, run, until, join } = await room(four)
    run(2.5)
    start(sessions[0])
    until('writing')
    say(sessions[3], ['still mine'])
    run(1)
    closeSession(sessions.pop()!)
    run(0.5)
    sessions.push(await join('dan'))
    run(4)
    expect(sessions[3].mine.texts).toEqual(['still mine'])
    expect(sessions[0].court.trial!.excuses.map((one) => one.text)).toEqual(['still mine'])
    agree(sessions)
  })

  test('one of whom looks at another app for ten seconds, and is waited for', async () => {
    const { sessions, run, until } = await room(four)
    run(2.5)
    start(sessions[0])
    until('writing')
    const [ann, bob, cat, dan] = sessions
    for (const one of [ann, bob, cat]) say(one, ['done'])
    sessions.pop()
    run(10)
    expect(ann.court.phase).toBe('writing')
    advance(dan, 10)
    sessions.push(dan)
    say(dan, ['sorry, my mum'])
    run(2)
    expect(ann.court.trial!.excuses).toHaveLength(4)
  })

  test('whose machines all hang for a while, and who go on from there', async () => {
    const { sessions, run, until } = await room(four)
    run(2.5)
    start(sessions[0])
    until('writing')
    say(sessions[1], ['before'])
    run(1)
    for (let hang = 0; hang < 12; hang += 1) for (const one of sessions) advance(one, 2.4)
    for (const one of sessions) say(one, ['after'])
    until('voting')
    agree(sessions)
    expect(sessions[0].court.trial!.excuses.map((one) => one.text)).toEqual(['after', 'after', 'after', 'after'])
  })

  test('play cards that reach everybody once', async () => {
    const { sessions, run, until } = await room(four)
    run(2.5)
    start(sessions[0])
    until('writing')
    for (const one of sessions) personOf(one.court, 'dan')!.hand = ['twice', 'mum']
    expect(playCard(sessions[3], 'tissues')).toBe(false)
    expect(playCard(sessions[3], 'twice')).toBe(true)
    say(sessions[3], ['one', 'two'])
    run(3)
    agree(sessions)
    expect(sessions[1].court.trial!.plays).toEqual([{ by: 'dan', card: 'twice', at: '' }])
    expect(sessions[1].court.trial!.excuses.map((one) => one.text)).toEqual(['one', 'two'])
    expect(personOf(sessions[1].court, 'dan')!.hand).toEqual(['mum'])
  })

  test('do not repeat themselves while nothing happens', async () => {
    let sent = 0
    const { sessions, run, until } = await room(four, () => (sent += 1) < 0)
    run(3)
    sent = 0
    run(10)
    // Four saying "still here", and one saying how the lobby stands.
    expect(sent / 10).toBeLessThan(7)
    start(sessions[0])
    until('writing')
    sent = 0
    run(10)
    expect(sent / 10).toBeLessThan(7)
  })
})

describe('too few', () => {
  test('two cannot begin, and two who are left can stop', async () => {
    const { sessions, run, until, join } = await room(['ann', 'bob'])
    run(2.5)
    start(sessions[0])
    run(1)
    expect(sessions[0].court.phase).toBe('lobby')
    sessions.push(await join('cat'))
    run(2)
    start(sessions[1])
    until('writing')
    closeSession(sessions.pop()!)
    until('verdict')
    run(40)
    expect(sessions[1].court.phase).toBe('verdict')
    giveUp(sessions[1])
    until('done')
  })
})

describe('the wire', () => {
  test('a whole court is small, and survives the trip', async () => {
    const { sessions, run, until } = await room(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'])
    run(2.5)
    start(sessions[0])
    until('writing')
    for (const one of sessions) say(one, ['x'.repeat(140)])
    until('voting')
    const packed = JSON.stringify(sessions[0].court)
    expect(packed.length).toBeLessThan(4000)
    expect(readCourt(JSON.parse(packed))).toEqual(JSON.parse(packed))
  })

  test('nonsense is not believed', async () => {
    for (const raw of [null, 3, 'x', [], {}, { from: '' }, { from: 4 }]) expect(readHere(raw)).toBeNull()
    expect(readHere({ from: 'a', doings: { serial: 1, no: 1, vote: 0, texts: ['a', 'b', 'c'], plays: [] } })!.doings).toBeNull()
    expect(readHere({ from: 'a', doings: { serial: 1, no: 1, vote: 0, texts: [], plays: ['ace'] } })!.doings).toBeNull()
    expect(readAsk({ from: 'a', ask: 'format the disk' })).toBeNull()
    const { sessions, run, until } = await room(['a', 'b', 'c'])
    run(2.5)
    start(sessions[0])
    until('writing')
    const good = JSON.parse(JSON.stringify(sessions[0].court)) as Record<string, unknown>
    const trial = good.trial as Record<string, unknown>
    expect(readCourt(good)).not.toBeNull()
    const bad = [
      null, {}, { ...good, phase: 'party' }, { ...good, trial: null }, { ...good, left: 'x' }, { ...good, people: [{}] }, { ...good, people: Array(9).fill((good.people as unknown[])[0]) },
      { ...good, trial: { ...trial, crime: 9999 } }, { ...good, trial: { ...trial, votes: [{ by: 'a', for: 3 }] } }, { ...good, trial: { ...trial, excuses: [{ by: 'a', text: '\u200b' }] } },
    ]
    for (const raw of bad) expect(readCourt(raw)).toBeNull()
  })
})
