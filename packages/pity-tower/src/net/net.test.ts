import { describe, expect, it } from 'bun:test'
import { memoryHost, memoryNetwork } from '@kxb/xp/host'
import { at, landOf, type Game } from '../sim'
import { advance, closeSession, command, here, mySide, openSession, setPace, start, type Session } from '.'
import { ASK, print } from './wire'

const NIGHT = { seed: 77, level: 'fair', side: 0 } as const

function room() {
  const network = memoryNetwork()
  return async (id: string) => openSession({ id, name: id.toUpperCase() }, await memoryHost({ player: { id, name: id }, network }).network.join('night'))
}
/** Real time, in the small uneven pieces a page would give it. */
async function pass(seconds: number, ...sessions: Session[]) {
  for (let gone = 0; gone < seconds; gone += 0.05) {
    for (const one of sessions) advance(one, 0.05)
    if (Math.round(gone / 0.05) % 4 === 0) await new Promise((go) => setTimeout(go, 0))
  }
}
/** Both at the same step, which the follower reaches a beat late. */
async function level(keeper: Session, other: Session) {
  setPace(keeper, { paused: true })
  await pass(2, keeper, other)
  expect(other.game!.tick).toBe(keeper.game!.tick)
  expect(print(other.game!)).toBe(print(keeper.game!))
  setPace(keeper, { paused: false })
}
const anywhere = (game: Game, skip = 0) => {
  const { ground } = landOf(game.seed)
  const cell = ground.map((kind, index) => (kind === 'free' ? index : -1)).filter((index) => index >= 0)[skip]
  return { x: cell % at(0, 1), y: Math.floor(cell / at(0, 1)) }
}
async function pair() {
  const join = room()
  const [ann, bob] = [await join('ann'), await join('bob')]
  await pass(4, ann, bob)
  return { ann, bob, join }
}

describe('one night, two people', () => {
  it('starts for both, with a side each', async () => {
    const { ann, bob } = await pair()
    expect([ann.keeping, bob.keeping]).toEqual([true, false])
    start(ann, NIGHT)
    await pass(1, ann, bob)
    expect([mySide(ann), mySide(bob)]).toEqual([0, 1])
    await level(ann, bob)
  })

  it('lets whoever does not keep the clock start it, and gives them the side they asked for', async () => {
    const { ann, bob } = await pair()
    start(bob, NIGHT)
    await pass(1, ann, bob)
    expect([mySide(ann), mySide(bob)]).toEqual([1, 0])
  })

  it('stays in step while both of them are busy', async () => {
    const { ann, bob } = await pair()
    start(ann, NIGHT)
    await pass(1, ann, bob)
    expect(command(ann, { do: 'build', kind: 'palm', ...anywhere(ann.game!) })).toBeNull()
    for (let turn = 0; turn < 12; turn += 1) {
      command(bob, { do: 'send', kind: 'skater', gate: turn % 2 === 0 ? 0 : 1 })
      command(ann, { do: 'build', kind: 'palm', ...anywhere(ann.game!, 3 + turn * 4) })
      await pass(3, ann, bob)
    }
    await level(ann, bob)
    expect(ann.game!.tally.sent).toBeGreaterThan(5)
    expect(bob.game!.towers.length).toBeGreaterThan(2)
  })

  it('refuses at once, and does not let one side play the other', async () => {
    const { ann, bob } = await pair()
    start(ann, NIGHT)
    await pass(1, ann, bob)
    expect(command(bob, { do: 'build', kind: 'palm', ...anywhere(bob.game!) })).toBeTruthy()
    bob.socket!.send(ASK, { from: 'bob', command: { do: 'build', kind: 'palm', ...anywhere(bob.game!) } })
    await pass(1, ann, bob)
    expect(ann.game!.towers).toHaveLength(0)
  })

  it('mends itself when one of them has somehow got it wrong', async () => {
    const { ann, bob } = await pair()
    start(ann, NIGHT)
    await pass(1, ann, bob)
    bob.game!.coins += 500
    await pass(12, ann, bob)
    await level(ann, bob)
  })
})

describe('coming and going', () => {
  it('gives the chair to the computer, and the clock to whoever stays', async () => {
    const { ann, bob, join } = await pair()
    start(ann, NIGHT)
    await pass(3, ann, bob)
    closeSession(ann)
    await pass(8, bob)
    expect(bob.keeping).toBe(true)
    expect(bob.game!.chairs[0].person).toBeNull()
    await pass(20, bob)
    // The Janitor has moved in and got to work.
    expect(bob.game!.towers.length).toBeGreaterThan(0)
    const again = await join('ann')
    await pass(6, bob, again)
    expect(mySide(again)).toBe(0)
    await level(bob, again)
  })

  it('has a third person watch, and touch nothing', async () => {
    const { ann, bob, join } = await pair()
    start(ann, NIGHT)
    await pass(1, ann, bob)
    const cat = await join('cat')
    await pass(4, ann, bob, cat)
    expect(cat.game).not.toBeNull()
    expect(mySide(cat)).toBeNull()
    expect(command(cat, { do: 'rewind' })).toBeTruthy()
    start(cat, NIGHT)
    await pass(1, ann, bob, cat)
    expect(ann.night).toBe(1)
  })

  it('plays a second night the other way round', async () => {
    const { ann, bob } = await pair()
    start(ann, NIGHT)
    await pass(1, ann, bob)
    ann.game!.lights = 0
    ann.game!.winner = 1
    await pass(6, ann, bob)
    start(ann, { ...NIGHT, side: 1 })
    await pass(2, ann, bob)
    expect([mySide(ann), mySide(bob), bob.night]).toEqual([1, 0, 2])
    await level(ann, bob)
  })
})

describe('one person', () => {
  it('needs no wire, and has the computer opposite', () => {
    const solo = openSession({ id: 'me', name: 'YOU' })
    start(solo, { seed: 3, level: 'mild', side: 1 })
    for (let gone = 0; gone < 30; gone += 0.05) advance(solo, 0.05)
    expect(here(solo)).toHaveLength(0)
    expect(solo.game!.chairs[0].person).toBeNull()
    expect(solo.game!.towers.length).toBeGreaterThan(0)
  })
})
