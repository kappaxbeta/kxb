import { expect, it } from 'bun:test'
import { begin, buy, FUSE, give, have, lastsUntil, MOST_ROCKETS, present, type Rocket } from '../village'
import type { Haze } from './haze'
import type { Office } from './office'
import { countsOf, Stash } from './stash'

function setUp() {
  const [mine, theirs] = [begin(1, 'dragon', '', 0), begin(2, 'turtle', '', 0)]
  const log: string[] = []
  const office = { village: () => theirs, empty: () => {}, changed: () => {}, sound: { firework: () => log.push('sound') } } as unknown as Office
  const stash = new Stash(office, { take: (kind: string) => log.push(kind) } as unknown as Haze, { mine: () => mine, ahead: () => ({ place: 'club', x: 0, y: 0, z: 0 }), lit: () => log.push('lit'), keep: () => log.push('keep') })
  return { mine, stash, log }
}

it('uses what is in the player’s own pockets, also in somebody else’s village', () => {
  const { mine, stash, log } = setUp()
  mine.bits = 100
  for (const kind of ['weed', 'lsd', 'firework'] as const) expect(buy(mine, `treat:${kind}`)).toBe(true)
  expect(mine.bits).toBe(20)
  for (const kind of ['weed', 'lsd', 'firework'] as const) stash.use(kind)
  expect(log).toEqual(['weed', 'keep', 'lsd', 'keep', 'sound', 'lit', 'keep'])
  expect(countsOf(mine)).toEqual({ weed: 0, lsd: 0, firework: 0 })
  stash.use('weed')
  expect(log).toHaveLength(7)
  expect(stash.rockets[0]).toMatchObject({ place: 'club' })
})
it('lights one firework at a time, and clears them away afterwards', () => {
  const { mine, stash } = setUp()
  give(mine, 'treat:firework', 5)
  stash.use('firework')
  stash.use('firework')
  expect(have(mine, 'treat:firework')).toBe(4)
  const rocket = stash.rockets[0]
  for (let index = 0; index < 20; index += 1) stash.light({ ...rocket, id: index } as Rocket)
  expect(stash.rockets).toHaveLength(MOST_ROCKETS)
  stash.update(rocket.at + FUSE * 1000)
  expect(stash.rockets).toHaveLength(MOST_ROCKETS)
  stash.update(lastsUntil(rocket) + 1)
  expect(stash.rockets).toHaveLength(0)
})
it('never gives any of it to a neighbour', () => {
  const { mine } = setUp()
  give(mine, 'treat:weed')
  expect(present(mine, 'turtle', 'treat:weed', 0)).toBeFalsy()
  expect(have(mine, 'treat:weed')).toBe(1)
})
