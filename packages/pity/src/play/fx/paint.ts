import { PAINT, PIT } from '../../art/palette'
import { COLUMNS, HIDDEN, ROWS } from '../../rules/well'
import type { Clear, Show } from './show'

/**
 * The show, drawn over the well and well past its edges.
 *
 * One unit is one block and the origin is the well's top-left corner; whoever
 * calls this has already scaled. Light is added rather than painted on, so two
 * beams crossing are brighter than either.
 */

type Ctx = CanvasRenderingContext2D

const VISIBLE = ROWS - HIDDEN
const out = (t: number) => 1 - (1 - t) ** 3

function rainbow(ctx: Ctx, from: number, to: number, shift = 0, light = 58): CanvasGradient {
  const paint = ctx.createLinearGradient(from, 0, to, 0)
  for (let at = 0; at <= 6; at++) {
    paint.addColorStop(at / 6, `hsl(${(at / 6) * 330 + shift} 100% ${light}%)`)
  }
  return paint
}

/** The column of light a dropped piece leaves behind it, and a blink where it hit. */
function trail(ctx: Ctx, { trail, calm }: Show) {
  if (!trail) return
  const left = 1 - trail.age / 0.28
  if (left <= 0) return
  ctx.fillStyle = PAINT[trail.kind].face
  ctx.globalAlpha = left * 0.5
  for (const { x, y } of trail.cells) ctx.fillRect(x, y, 1, 1)
  if (calm || trail.fell < 2) return
  for (const x of new Set(trail.cells.map((cell) => cell.x))) {
    const top = Math.min(...trail.cells.filter((cell) => cell.x === x).map(({ y }) => y))
    const length = Math.min(trail.fell, top)
    const fade = ctx.createLinearGradient(0, top - length, 0, top)
    fade.addColorStop(0, 'transparent')
    fade.addColorStop(1, PAINT[trail.kind].face)
    ctx.fillStyle = fade
    ctx.fillRect(x + 0.08, top - length, 0.84, length)
  }
}

/** Each full row as a bar of rainbow that shoots out of both sides of the pit. */
function bars(ctx: Ctx, { rows, age }: Clear, calm: boolean) {
  const t = age / 0.5
  if (t >= 1) return
  const reach = calm ? 0 : out(t) * 5
  const height = calm ? 1 : 1 - out(t) * 0.9
  ctx.globalAlpha = 1 - t
  ctx.fillStyle = rainbow(ctx, -reach, COLUMNS + reach)
  // A wide soft bar and a thin bright one: a beam has a core.
  for (const [thick, alpha] of [[1.6, 0.35], [0.8, 0.7], [0.25, 1]]) {
    ctx.globalAlpha = (1 - t) * alpha
    const tall = height * thick
    for (const y of rows) {
      ctx.beginPath()
      ctx.roundRect(-reach, y + (1 - tall) / 2, COLUMNS + reach * 2, tall, tall / 2)
      ctx.fill()
    }
  }
}

/** Rings, one per row cleared, each a step behind the last. */
function rings(ctx: Ctx, { rows, age }: Clear) {
  const middle = (Math.min(...rows) + Math.max(...rows) + 1) / 2
  rows.forEach((_, at) => {
    const t = (age - at * 0.09) / 0.75
    if (t <= 0 || t >= 1) return
    ctx.strokeStyle = rainbow(ctx, -6, COLUMNS + 6, at * 80 + age * 300)
    ctx.beginPath()
    ctx.arc(COLUMNS / 2, middle, out(t) * (7 + rows.length * 1.5), 0, Math.PI * 2)
    for (const [width, alpha] of [[1.5, 0.12], [0.7, 0.25], [0.14, 0.9]]) {
      ctx.globalAlpha = (1 - t) * alpha
      ctx.lineWidth = width
      ctx.stroke()
    }
  })
}

function sparks(ctx: Ctx, { sparks }: Show) {
  const base = ctx.getTransform()
  for (const { x, y, age, life, size, hue, spin } of sparks) {
    if (age < 0) continue
    const left = 1 - age / life
    const side = size * (0.4 + left * 0.6)
    ctx.globalAlpha = Math.min(1, left * 2)
    ctx.fillStyle = `hsl(${hue} 100% ${56 + left * 10}%)`
    ctx.translate(x, y)
    ctx.rotate(spin * age)
    ctx.fillRect(-side / 2, -side / 2, side, side)
    // A shard of glass catches the light along one edge.
    ctx.fillStyle = 'rgb(255 255 255 / 0.75)'
    ctx.fillRect(-side / 2, -side / 2, side, side * 0.28)
    ctx.setTransform(base)
  }
}

/** The pit's rim, burning for a while after a clear. */
function rim(ctx: Ctx, { heat }: Show, now: number) {
  if (heat < 0.02) return
  ctx.strokeStyle = rainbow(ctx, 0, COLUMNS, now / 4)
  for (const width of [0.12, 0.4, 0.9]) {
    ctx.globalAlpha = heat * (0.16 / width + 0.08)
    ctx.lineWidth = width
    ctx.strokeRect(-0.06, -0.06, COLUMNS + 0.12, VISIBLE + 0.12)
  }
}

/** A new level climbs the pit as one band of light. */
function level(ctx: Ctx, { levelled, calm }: Show) {
  const t = levelled / 0.9
  if (calm || t >= 1) return
  const y = VISIBLE * (1 - t)
  const fade = ctx.createLinearGradient(0, y, 0, y + 5)
  fade.addColorStop(0, `hsl(${t * 330} 100% 70%)`)
  fade.addColorStop(1, 'transparent')
  ctx.globalAlpha = (1 - t) * 0.6
  ctx.fillStyle = fade
  ctx.fillRect(0, y, COLUMNS, Math.min(5, VISIBLE - y))
}

function words(ctx: Ctx, { rows, points, age }: Clear, shout: string, calm: boolean) {
  const four = rows.length === 4
  const t = age / (four ? 1.5 : 0.9)
  if (t >= 1) return
  const text = (what: string, size: number, y: number) => {
    const pop = calm ? 1 : 0.6 + 0.4 * out(Math.min(1, age / 0.2))
    ctx.font = `800 ${size * pop}px ui-sans-serif, system-ui, sans-serif`
    ctx.lineWidth = size * 0.22
    ctx.strokeText(what, COLUMNS / 2, y, COLUMNS * 0.92)
    ctx.fillText(what, COLUMNS / 2, y, COLUMNS * 0.92)
  }
  ctx.globalAlpha = Math.min(1, (1 - t) * 2.5)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = PIT.ink
  ctx.fillStyle = rainbow(ctx, 0.5, COLUMNS - 0.5, calm ? 0 : -age * 260, 74)
  if (four) text(shout, 1.9, VISIBLE * 0.3)
  const rise = calm ? 0 : out(t) * 2
  text(`+${points.toLocaleString()}`, 1.1, Math.max(1, Math.min(...rows) - 0.6 - rise))
}

export function paint(ctx: Ctx, show: Show, now: number, shout: string) {
  ctx.globalCompositeOperation = 'lighter'
  trail(ctx, show)
  level(ctx, show)
  rim(ctx, show, now)
  if (show.clear) {
    bars(ctx, show.clear, show.calm)
    if (!show.calm) rings(ctx, show.clear)
  }
  ctx.globalCompositeOperation = 'source-over'
  // Solid, unlike the light: a thousand added together is just white.
  sparks(ctx, show)
  if (show.clear) words(ctx, show.clear, shout, show.calm)
  ctx.globalAlpha = 1
}
