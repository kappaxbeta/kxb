import { describe, expect, test } from 'bun:test'

import { shuffledBag } from './bag'
import { act, ghostOf, newGame, tick, type Game } from './game'
import { KINDS, cellsOf, type Kind, type Turn } from './pieces'
import { gravityMs, levelAt, pointsFor } from './score'
import { COLUMNS, HIDDEN, ROWS, emptyWell, fits, type Well } from './well'

/** A well drawn from the bottom up, so a test reads like the thing it tests. */
function stacked(...rows: string[]): Well {
  const top = ROWS - rows.length
  return emptyWell().map((row, y) =>
    y < top ? row : [...rows[y - top]].map((mark): Kind | null => (mark === '#' ? 'J' : null)),
  )
}

const having = (game: Game, kind: Kind, well: Well, turn: Turn = 0): Game => ({
  ...game,
  well,
  piece: { kind, turn, x: 3, y: 0 },
})

describe('the pieces', () => {
  test('four cells each, whichever way up', () => {
    for (const kind of KINDS) {
      for (const turn of [0, 1, 2, 3] as const) {
        const cells = cellsOf({ kind, turn, x: 0, y: 0 })
        expect(new Set(cells.map(({ x, y }) => `${x},${y}`)).size).toBe(4)
      }
    }
  })

  test('a bag is one of each, and the seed decides the order', () => {
    const [bag, next] = shuffledBag(7)
    expect([...bag].sort()).toEqual([...KINDS].sort())
    expect(shuffledBag(7)[0]).toEqual(bag)
    expect(next).not.toBe(7)
  })
})

describe('moving', () => {
  test('a wall stops it', () => {
    let game = newGame(1)
    for (let i = 0; i < 20; i++) game = act(game, 'left')
    expect(Math.min(...cellsOf(game.piece).map(({ x }) => x))).toBe(0)
    for (let i = 0; i < 20; i++) game = act(game, 'right')
    expect(Math.max(...cellsOf(game.piece).map(({ x }) => x))).toBe(COLUMNS - 1)
  })

  test('turning against a wall slides off it', () => {
    for (const kind of KINDS) {
      for (const wall of ['left', 'right'] as const) {
        let game = having(newGame(1), kind, emptyWell())
        game = { ...game, piece: { ...game.piece, y: 8 } }
        game = act(game, 'cw')
        for (let i = 0; i < 20; i++) game = act(game, wall)
        const before = game.piece.turn
        game = act(game, 'cw')
        expect(game.piece.turn).not.toBe(before)
        expect(fits(game.well, game.piece)).toBe(true)
      }
    }
  })

  test('four turns is where you started', () => {
    for (const kind of KINDS) {
      const start = { ...having(newGame(1), kind, emptyWell()), piece: { kind, turn: 0 as const, x: 3, y: 8 } }
      let game: Game = start
      for (let i = 0; i < 4; i++) game = act(game, 'cw')
      expect(game.piece).toEqual(start.piece)
    }
  })
})

describe('landing', () => {
  test('the long one down the gap takes four, and the rest comes down', () => {
    const gap = '#########.'
    const before = having(newGame(1), 'I', stacked('#.........', gap, gap, gap, gap), 1)
    let game = before
    for (let i = 0; i < 9; i++) game = act(game, 'right')
    game = act(game, 'drop')

    expect(game.lines).toBe(4)
    expect(game.cleared.rows).toHaveLength(4)
    expect(game.score).toBeGreaterThanOrEqual(800)
    expect(game.well[ROWS - 1][0]).toBe('J')
    expect(game.well.flat().filter(Boolean)).toHaveLength(1)
  })

  test('it rests before it sets, and a nudge buys time but not for ever', () => {
    let game = newGame(1)
    game = { ...game, piece: ghostOf(game) }
    game = tick(game, 400)
    expect(game.well.flat().every((cell) => cell === null)).toBe(true)

    let pushes = 0
    while (game.well.flat().every((cell) => cell === null) && pushes < 100) {
      game = act(game, pushes % 2 ? 'left' : 'right')
      game = tick(game, 400)
      pushes++
    }
    expect(pushes).toBeGreaterThan(5)
    expect(pushes).toBeLessThan(30)
  })

  test('holding swaps once per piece', () => {
    const start = newGame(3)
    const once = act(start, 'hold')
    expect(once.held).toBe(start.piece.kind)
    expect(act(once, 'hold')).toBe(once)
    expect(act(act(once, 'drop'), 'hold').piece.kind).toBe(start.piece.kind)
  })

  test('dropping everything in the middle is, in the end, a pity', () => {
    let game = newGame(5)
    let pieces = 0
    while (!game.over && pieces < 100) {
      game = act(game, 'drop')
      pieces++
    }
    expect(game.over).toBe(true)
    expect(act(game, 'left')).toBe(game)
    expect(tick(game, 1000)).toBe(game)
  })
})

describe('the numbers', () => {
  test('it only ever gets faster, and never stops being a number', () => {
    for (let level = 2; level <= 20; level++) {
      expect(gravityMs(level)).toBeLessThan(gravityMs(level - 1))
    }
    expect(gravityMs(200)).toBe(gravityMs(20))
    expect(gravityMs(200)).toBeGreaterThan(0)
  })

  test('ten lines a level, and two fours running pay half as much again', () => {
    expect([0, 9, 10, 25].map(levelAt)).toEqual([1, 1, 2, 3])
    expect(pointsFor(4, 1, 0, false)).toBe(800)
    expect(pointsFor(4, 2, 0, true)).toBe(2400)
  })

  test('pressing down speeds it up without a lurch', () => {
    const waited = tick(newGame(2), 950)
    expect(tick(waited, 16, true).piece.y - waited.piece.y).toBe(1)
  })

  test('gravity arrives at the floor whatever the frame rate', () => {
    const slow = tick(newGame(2), 3000)
    let fast = newGame(2)
    for (let i = 0; i < 300; i++) fast = tick(fast, 10)
    expect(slow.piece.y).toBe(fast.piece.y)
    expect(slow.piece.y).toBeGreaterThanOrEqual(HIDDEN)
  })
})
