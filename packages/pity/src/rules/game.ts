import { topUp } from './bag'
import { kicksFor } from './kicks'
import { boxOf, cellsOf, type Kind, type Piece, type Turn } from './pieces'
import { gravityMs, levelAt, pointsFor } from './score'
import { COLUMNS, HIDDEN, clear, emptyWell, fits, land, type Well } from './well'

/**
 * A whole game, as a value.
 *
 * `act` is a press and `tick` is time passing; both take a game and give back
 * the next one. Nothing here reads a clock or a key, which is why a run can be
 * played to its end inside a test.
 */

/** How long a piece rests before it sets, and how often a nudge may restart that. */
const LOCK_MS = 500
const MAX_NUDGES = 15
/** Holding down falls this much faster. */
const SOFT = 20

export type Action = 'left' | 'right' | 'cw' | 'ccw' | 'drop' | 'hold'

export interface Game {
  well: Well
  piece: Piece
  queue: Kind[]
  seed: number
  held: Kind | null
  /** One swap per piece, or holding is a way to never land. */
  swapped: boolean
  score: number
  lines: number
  level: number
  /** Consecutive pieces that cleared something. */
  streak: number
  /** Whether the last clear was four. */
  four: boolean
  /** The last clear, numbered so a renderer can tell a new one from the same one. */
  cleared: { id: number; rows: number[]; points: number }
  /** The last piece to set, and how far it was dropped. Numbered for the same reason. */
  landed: { id: number; piece: Piece | null; fell: number }
  over: boolean
  /** Milliseconds owed to gravity, and spent resting. */
  falling: number
  resting: number
  nudges: number
}

const arriving = (kind: Kind): Piece => ({
  kind,
  turn: 0,
  x: Math.floor((COLUMNS - boxOf(kind)) / 2),
  y: 0,
})

const below = (piece: Piece): Piece => ({ ...piece, y: piece.y + 1 })

/** Put a piece at the top. If it does not fit, that was the game. */
function enter(game: Game, kind: Kind): Game {
  const piece = arriving(kind)
  // One row down at once when there is room, so it is seen the moment it exists
  // rather than a whole second later at level one.
  const seen = below(piece)
  return {
    ...game,
    piece: fits(game.well, seen) ? seen : piece,
    falling: 0,
    resting: 0,
    nudges: 0,
    over: !fits(game.well, piece),
  }
}

function next(game: Game): Game {
  const [kind, ...rest] = game.queue
  const [queue, seed] = topUp(rest, game.seed)
  return enter({ ...game, queue, seed }, kind)
}

export function newGame(seed: number): Game {
  const [queue, after] = topUp([], seed)
  return next({
    well: emptyWell(),
    piece: arriving('I'),
    queue,
    seed: after,
    held: null,
    swapped: false,
    score: 0,
    lines: 0,
    level: 1,
    streak: 0,
    four: false,
    cleared: { id: 0, rows: [], points: 0 },
    landed: { id: 0, piece: null, fell: 0 },
    over: false,
    falling: 0,
    resting: 0,
    nudges: 0,
  })
}

/** Where the piece would land if it were let go. */
export function ghostOf({ well, piece }: Game): Piece {
  let at = piece
  while (fits(well, below(at))) at = below(at)
  return at
}

function settle(before: Game, fell = 0): Game {
  const landed = { id: before.landed.id + 1, piece: before.piece, fell }
  const game = { ...before, landed }

  // Entirely above the rim is lost even when the next piece would still fit.
  if (cellsOf(game.piece).every(({ y }) => y < HIDDEN)) {
    return { ...game, well: land(game.well, game.piece), over: true }
  }

  const { well, rows } = clear(land(game.well, game.piece))
  const count = rows.length
  const lines = game.lines + count
  const points = count ? pointsFor(count, game.level, game.streak, game.four) : 0
  return next({
    ...game,
    well,
    lines,
    level: levelAt(lines),
    score: game.score + points,
    streak: count ? game.streak + 1 : 0,
    four: count ? count === 4 : game.four,
    cleared: count ? { id: game.cleared.id + 1, rows, points } : game.cleared,
    swapped: false,
  })
}

/** Moved by hand: take the new place, and give it a moment more before it sets. */
function nudge(game: Game, piece: Piece): Game {
  if (game.nudges >= MAX_NUDGES) return { ...game, piece }
  // Only a piece that had been resting spends one, or steering a long way down
  // would use them all up in mid-air.
  const spent = game.resting > 0 ? 1 : 0
  return { ...game, piece, resting: 0, nudges: game.nudges + spent }
}

function shift(game: Game, by: -1 | 1): Game {
  const piece = { ...game.piece, x: game.piece.x + by }
  return fits(game.well, piece) ? nudge(game, piece) : game
}

function turn(game: Game, by: 1 | 3): Game {
  const { piece, well } = game
  const to = ((piece.turn + by) % 4) as Turn
  for (const kick of kicksFor(piece.kind, piece.turn, to)) {
    const tried = { ...piece, turn: to, x: piece.x + kick.x, y: piece.y + kick.y }
    if (fits(well, tried)) return nudge(game, tried)
  }
  return game
}

function drop(game: Game): Game {
  const piece = ghostOf(game)
  const fell = piece.y - game.piece.y
  return settle({ ...game, piece, score: game.score + 2 * fell }, fell)
}

function hold(game: Game): Game {
  if (game.swapped) return game
  const kept = { ...game, held: game.piece.kind, swapped: true }
  return game.held ? enter(kept, game.held) : next(kept)
}

export function act(game: Game, action: Action): Game {
  if (game.over) return game
  switch (action) {
    case 'left':
      return shift(game, -1)
    case 'right':
      return shift(game, 1)
    case 'cw':
      return turn(game, 1)
    case 'ccw':
      return turn(game, 3)
    case 'drop':
      return drop(game)
    case 'hold':
      return hold(game)
  }
}

/** Let time pass. `soft` is whether down is being held. */
export function tick(game: Game, ms: number, soft = false): Game {
  if (game.over) return game

  if (!fits(game.well, below(game.piece))) {
    const resting = game.resting + ms
    return resting >= LOCK_MS ? settle(game) : { ...game, resting, falling: 0 }
  }

  const step = gravityMs(game.level) / (soft ? SOFT : 1)
  let { piece, score } = game
  // Never more than one row owed: the wait built up at walking pace would
  // otherwise be spent all at once, as a lurch, the instant down is pressed.
  let falling = Math.min(game.falling, step) + ms
  while (falling >= step && fits(game.well, below(piece))) {
    piece = below(piece)
    falling -= step
    if (soft) score += 1
  }
  // Resting is deliberately left alone: a piece that slips off a ledge keeps the
  // nudges it has spent, so it cannot be juggled for ever.
  return { ...game, piece, score, falling }
}
