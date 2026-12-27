import { further, inView, type View } from './camera'
import { sunRadius, sunX } from './draw-sky'
import { neon } from './neon'
import { INK, WATER } from './palette'
import { DEPTH, METRE } from './sea'
import type { Surface } from './surface'
import { waterline } from './surface'

/**
 * The water itself: pink where the sky is in it, indigo where it is not, with
 * the sun's reflection broken up on top, light coming down in shafts, and a
 * faint grid hanging in the deep because this is that kind of sea.
 */
export interface Water {
  snow: { x: number; y: number; z: number }[]
}

export const makeWater = (): Water => ({
  snow: Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7 })),
})

const BOTTOM = DEPTH + 60

export function drawWater(
  ctx: CanvasRenderingContext2D,
  v: View,
  water: Water,
  surface: Surface,
  light: number,
  clock: number,
) {
  const { w } = v.sea
  const top = waterline(surface, w, clock)
  const body = new Path2D()
  body.moveTo(-20, 0)
  for (const p of top) body.lineTo(p.x, p.y)
  body.lineTo(w + 20, 0)
  body.lineTo(w + 20, BOTTOM)
  body.lineTo(-20, BOTTOM)
  body.closePath()
  const paint = ctx.createLinearGradient(0, 0, 0, DEPTH)
  for (const [at, c] of WATER) paint.addColorStop(at, c)
  ctx.fillStyle = paint
  ctx.fill(body)
  if (light < 1) {
    // The dark comes from above, so the top loses the most.
    const dusk = ctx.createLinearGradient(0, 0, 0, DEPTH * 0.6)
    dusk.addColorStop(0, `rgba(10, 4, 32, ${0.6 * (1 - light)})`)
    dusk.addColorStop(1, 'rgba(10, 4, 32, 0)')
    ctx.fillStyle = dusk
    ctx.fill(body)
  }

  drawGrid(ctx, v, clock)
  if (inView(v, 0, 240)) {
    drawShafts(ctx, v, light, clock)
    drawReflection(ctx, v, light, clock)
  }
  drawSnow(ctx, v, water, clock)

  if (!inView(v, -8, 12)) return
  const edge = new Path2D()
  for (const p of top) edge.lineTo(p.x, p.y)
  neon(ctx, edge, INK.aqua, 0.8)
}

function drawReflection(ctx: CanvasRenderingContext2D, v: View, light: number, clock: number) {
  const r = sunRadius(v)
  const x = sunX(v)
  const seen = Math.min(1, 0.15 + light * 1.4)
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 15; i++) {
    const wide = r * 1.8 * (1 - i / 17) * (0.72 + 0.28 * Math.sin(clock * 1.9 + i * 1.7))
    const off = Math.sin(clock * 1.3 + i * 2.1) * 3
    ctx.globalAlpha = 0.5 * (1 - i / 15) * seen
    ctx.fillStyle = i < 5 ? INK.peach : i < 10 ? INK.pink : INK.lilac
    ctx.fillRect(x - wide / 2 + off, 4 + i * 5.2, wide, 2.4 - i * 0.09)
  }
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}

function drawShafts(ctx: CanvasRenderingContext2D, v: View, light: number, clock: number) {
  const { w } = v.sea
  const paint = ctx.createLinearGradient(0, 0, 0, 230)
  paint.addColorStop(0, `rgba(255, 150, 210, ${0.05 + 0.13 * light})`)
  paint.addColorStop(1, 'rgba(120, 90, 255, 0)')
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = paint
  for (let i = 0; i < 6; i++) {
    const x = w * (0.1 + 0.17 * i) + Math.sin(clock * 0.3 + i * 2) * 9
    const wide = 8 + 7 * Math.sin(clock * 0.5 + i * 1.3)
    ctx.beginPath()
    ctx.moveTo(x, 1)
    ctx.lineTo(x + wide + 6, 1)
    ctx.lineTo(x + wide * 2.4 - 40, 230)
    ctx.lineTo(x - 62, 230)
    ctx.fill()
  }
  ctx.globalCompositeOperation = 'source-over'
}

/** The grid in the deep, and how deep that is. */
function drawGrid(ctx: CanvasRenderingContext2D, v: View, clock: number) {
  const { w, h } = v.sea
  const cell = 34
  const from = Math.max(70, v.top)
  const to = Math.min(DEPTH - 14, v.top + h)
  if (to <= from) return
  const lines = new Path2D()
  for (let x = ((clock * 1.5) % cell) - cell; x < w + cell; x += cell) {
    lines.moveTo(x, from)
    // Bent a little, and slowly: it hangs in water.
    lines.quadraticCurveTo(x + Math.sin(clock * 0.4 + x) * 7, (from + to) / 2, x, to)
  }
  const shift = further(v, 0, 0.35)
  for (let y = Math.ceil((from - shift) / cell) * cell + shift; y < to; y += cell) {
    lines.moveTo(0, y)
    lines.lineTo(w, y)
  }
  const paint = ctx.createLinearGradient(0, 70, 0, 330)
  paint.addColorStop(0, 'rgba(185, 103, 255, 0)')
  paint.addColorStop(1, 'rgba(120, 110, 255, 0.17)')
  ctx.strokeStyle = paint
  ctx.lineWidth = 0.5
  ctx.stroke(lines)
}

export function drawMarks(ctx: CanvasRenderingContext2D, v: View, font: string) {
  const { w } = v.sea
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  ctx.font = `8px ${font}`
  for (let y = 100; y < DEPTH; y += 100) {
    if (!inView(v, y - 6, y + 6)) continue
    ctx.globalAlpha = 0.55
    ctx.fillStyle = INK.aqua
    ctx.fillRect(w - 9, y - 0.4, 9, 0.8)
    ctx.fillText(`${y / METRE} M`, w - 12, y)
  }
  ctx.globalAlpha = 1
}

/** Bits. Nearer ones pass faster, which is most of what makes going down feel like going down. */
function drawSnow(ctx: CanvasRenderingContext2D, v: View, water: Water, clock: number) {
  const { w, h } = v.sea
  ctx.fillStyle = INK.ice
  for (const s of water.snow) {
    const x = (((s.x * w + Math.sin(clock * 0.4 + s.y * 20) * 6) % w) + w) % w
    const y = v.top + ((((s.y * h + clock * 3 * s.z - v.top * (0.5 + s.z)) % h) + h) % h)
    if (y < 6 || y > DEPTH) continue
    ctx.globalAlpha = 0.12 + 0.28 * s.z
    const r = 0.4 + s.z * 0.7
    ctx.fillRect(x, y, r, r)
  }
  ctx.globalAlpha = 1
}
