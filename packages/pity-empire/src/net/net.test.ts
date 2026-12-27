import { describe, expect, it } from 'bun:test'
import { memoryHost, memoryNetwork } from '@kxb/xp/host'
import { begin, findSpot, HZ, readGame, step, type Game, type Mode } from '../sim'
import { advance, closeSession, command, company, mine, openSession, setPace, type Session } from '.'
import { print } from './wire'

const copy = (game: Game): Game => JSON.parse(JSON.stringify(game)) as Game

async function pair(mode: Mode) {
  const network = memoryNetwork()
  const game = begin({ seed: 77, mode, level: 'fair', lords: 1 })
  const join = async (id: string, seat: number) => {
    const socket = await memoryHost({ player: { id, name: id }, network }).network.join('war')
    return openSession({ game: copy(game), me: { id, name: id }, seat, socket })
  }
  return { ann: await join('ann', 0), bob: await join('bob', 1), join }
}

/** Real time, in the small uneven pieces a page would give it. */
async function pass(seconds: number, ...sessions: Session[]) {
  for (let at = 0; at < seconds; at += 0.05) {
    for (const one of sessions) advance(one, 0.05)
    // Packing a whole war is a promise; let it land.
    if (Math.round(at / 0.05) % 4 === 0) await new Promise((go) => setTimeout(go, 0))
  }
}

/** Both at the same step, which the follower reaches a beat late. */
async function level(ann: Session, bob: Session) {
  setPace(ann, { paused: true })
  await pass(3, ann, bob)
  setPace(ann, { paused: false })
}

const place = (session: Session, kind: 'home' | 'farm') => {
  const planet = session.game.planets[mine(session)]
  const at = findSpot({ rng: 1 }, planet, kind)!
  return command(session, { do: 'build', planet: planet.id, kind, x: at[0], y: at[1] })
}

describe('one file, two people', () => {
  it('has one of them keep the clock and both see the same war', async () => {
    const { ann, bob } = await pair('together')
    await pass(4, ann, bob)
    expect(ann.keeping).toBe(true)
    expect(bob.keeping).toBe(false)
    expect(company(ann)).toHaveLength(1)
    expect(place(ann, 'home')).toBeNull()
    // Not in the same breath: both would pick the same plot, and only one can have it.
    await pass(1, ann, bob)
    expect(place(bob, 'farm')).toBeNull()
    await pass(8, ann, bob)
    await level(ann, bob)
    expect(ann.game.planets[0].buildings.map((one) => one.kind)).toEqual(['keep', 'home', 'farm'])
    expect(print(bob.game)).toBe(print(ann.game))
    expect(bob.game.tick).toBeGreaterThan(6 * HZ)
  })

  it('gives each their own empire when they play against each other, and the computer an empty chair', async () => {
    const { ann, bob } = await pair('against')
    await pass(4, ann, bob)
    expect([mine(ann), mine(bob)]).toEqual([0, 1])
    expect(place(bob, 'farm')).toBeNull()
    expect(command(bob, { do: 'build', planet: 0, kind: 'farm', x: 21, y: 21 })).toContain('not yours')
    await level(ann, bob)
    expect(ann.game.planets[1].buildings.some((one) => one.kind === 'farm')).toBe(true)
    expect(ann.game.empires[1]).toMatchObject({ away: false, name: 'bob' })
    closeSession(bob)
    await pass(6, ann)
    expect(ann.game.empires[1].away).toBe(true)
  })

  it('hands the clock over when its keeper goes, and gives the war back when they return', async () => {
    const { ann, bob, join } = await pair('together')
    await pass(5, ann, bob)
    closeSession(ann)
    await pass(8, bob)
    expect(bob.keeping).toBe(true)
    const { tick } = bob.game
    expect(tick).toBeGreaterThan(5 * HZ)
    // Back with the old save: the war that went on is the one that counts.
    const again = await join('ann', 0)
    await pass(5, again, bob)
    expect(again.keeping).toBe(false)
    expect(again.game.tick).toBeGreaterThan(tick)
    await level(bob, again)
    expect(print(again.game)).toBe(print(bob.game))
  })

  it('notices when the two wars are not the same, and mends it', async () => {
    const { ann, bob } = await pair('together')
    await pass(5, ann, bob)
    bob.game.empires[0].goods.gold += 1
    await pass(14, ann, bob)
    await level(ann, bob)
    expect(print(bob.game)).toBe(print(ann.game))
  })

  it('lets either of them set the pace', async () => {
    const { ann, bob } = await pair('together')
    await pass(4, ann, bob)
    setPace(bob, { speed: 3 })
    await pass(1, ann, bob)
    expect(ann.speed).toBe(3)
    expect(bob.speed).toBe(3)
  })
})

describe('reading a war', () => {
  it('takes what a game wrote, at any point in it, and nothing else', () => {
    const game = begin({ seed: 3, mode: 'solo', level: 'grim', lords: 2 })
    game.empires[0].away = true
    for (let index = 0; index < 16 * 60 * HZ; index += 1) {
      step(game)
      if (index % 1200 === 0) expect(readGame(copy(game)), `tick ${game.tick}`).not.toBeNull()
    }
    for (const bad of [null, 4, 'x', [], {}, { v: 2 }]) expect(readGame(bad)).toBeNull()
    const spoil = (change: (game: Game) => void) => {
      const other = copy(game)
      change(other)
      return readGame(other)
    }
    expect(spoil((one) => void (one.planets[0].owner = 9))).toBeNull()
    expect(spoil((one) => void (one.planets[0].buildings[0].kind = 'constructor' as never))).toBeNull()
    expect(spoil((one) => void (one.empires[0].goods.gold = Number.NaN))).toBeNull()
    expect(spoil((one) => void (one.planets[0].buildings[0].x = 90))).toBeNull()
    expect(spoil((one) => void (one.empires[1].name = { toString: 1 } as never))).toBeNull()
  }, 30_000)
})
