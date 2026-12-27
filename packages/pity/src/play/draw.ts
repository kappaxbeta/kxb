import { PAINT, PIT } from '../art/palette'
import { ghostOf, type Game } from '../rules/game'
import { cellsOf, type Cell } from '../rules/pieces'
import { COLUMNS, HIDDEN, ROWS } from '../rules/well'
import type { Show } from './fx/show'
import type { Gems } from './gems'

/** The well, on a canvas. Everything here takes a game and leaves it alone. */

type Ctx = CanvasRenderingContext2D

export const VISIBLE = ROWS - HIDDEN

/** The falling piece is the one that is worried about it. */
function eyes(ctx: Ctx, cells: Cell[], size: number) {
  const seen = cells.filter(({ y }) => y >= HIDDEN)
  if (seen.length === 0) return
  const top = seen.reduce((a, b) => (b.y < a.y || (b.y === a.y && b.x < a.x) ? b : a))
  const y = (top.y - HIDDEN + 0.42) * size
  ctx.fillStyle = PIT.ink
  for (const at of [0.25, 0.59]) {
    ctx.beginPath()
    ctx.roundRect((top.x + at) * size, y, size * 0.16, size * 0.3, size * 0.08)
    ctx.fill()
  }
}

/** Dark glass: deeper towards the floor, with a sheen across the top corner. */
function pit(ctx: Ctx, size: number) {
  const [width, height] = [COLUMNS * size, VISIBLE * size]
  const depth = ctx.createLinearGradient(0, 0, 0, height)
  depth.addColorStop(0, PIT.wall)
  depth.addColorStop(1, PIT.deep)
  ctx.fillStyle = depth
  ctx.fillRect(0, 0, width, height)

  ctx.fillStyle = 'rgb(255 255 255 / 0.035)'
  for (let y = 0; y < VISIBLE; y++) {
    for (let x = 0; x < COLUMNS; x++) {
      ctx.beginPath()
      ctx.roundRect((x + 0.05) * size, (y + 0.05) * size, size * 0.9, size * 0.9, size * 0.18)
      ctx.fill()
    }
  }

  const sheen = ctx.createLinearGradient(0, 0, width, width)
  sheen.addColorStop(0, 'rgb(255 255 255 / 0.1)')
  sheen.addColorStop(0.5, 'transparent')
  ctx.fillStyle = sheen
  ctx.fillRect(0, 0, width, height)
}

function ghost(ctx: Ctx, game: Game, size: number) {
  const inset = size * 0.08
  const side = size - inset * 2
  const { face } = PAINT[game.piece.kind]
  ctx.strokeStyle = ctx.fillStyle = face
  ctx.lineWidth = Math.max(1, size * 0.06)
  for (const { x, y } of cellsOf(ghostOf(game))) {
    ctx.beginPath()
    ctx.roundRect(x * size + inset, (y - HIDDEN) * size + inset, side, side, size * 0.16)
    ctx.globalAlpha = 0.14
    ctx.fill()
    ctx.globalAlpha = 0.6
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}

/**
 * How far above its place a row still is, while the pile comes down.
 *
 * The rules move it at once; this is only the eye catching up. A row fell past
 * every cleared one that was beneath where it used to be.
 */
function sinking({ clear, calm }: Show): (y: number) => number {
  const t = clear ? clear.age / 0.22 : 1
  if (!clear || calm || t >= 1) return () => 0
  const gone = clear.rows
  // Walk up from the floor, skipping what was taken, to find where each came from.
  const from: number[] = []
  let old = VISIBLE - 1
  for (let y = VISIBLE - 1; y >= 0; y--) {
    while (gone.includes(old)) old--
    from[y] = old--
  }
  return (y) => (from[y] - y) * (1 - t * t)
}

/** The end: the colour goes out of it, from the floor up. */
function drain(ctx: Ctx, show: Show, size: number) {
  if (show.ended === Infinity) return
  const height = Math.min(1, show.ended / 0.6) * VISIBLE * size
  ctx.globalCompositeOperation = 'saturation'
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, VISIBLE * size - height, COLUMNS * size, height)
  ctx.globalCompositeOperation = 'source-over'
}

export function draw(ctx: Ctx, game: Game, size: number, show: Show, gems: Gems) {
  pit(ctx, size)
  const above = sinking(show)
  for (let y = HIDDEN; y < ROWS; y++) {
    const top = (y - HIDDEN + above(y - HIDDEN)) * size
    for (let x = 0; x < COLUMNS; x++) {
      const kind = game.well[y][x]
      if (kind) gems(ctx, x * size, top, size, kind)
    }
  }
  if (game.over) return drain(ctx, show, size)
  ghost(ctx, game, size)
  const cells = cellsOf(game.piece)
  // The one that is falling is the one that is lit.
  ctx.shadowColor = PAINT[game.piece.kind].face
  ctx.shadowBlur = size * 0.7
  for (const { x, y } of cells) gems(ctx, x * size, (y - HIDDEN) * size, size, game.piece.kind)
  ctx.shadowBlur = 0
  // Again, or each block wears its neighbour's glow.
  for (const { x, y } of cells) gems(ctx, x * size, (y - HIDDEN) * size, size, game.piece.kind)
  eyes(ctx, cells, size)
}
