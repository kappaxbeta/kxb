import { gap, type Field } from './field'
import { INK } from './palette'

/**
 * The sheet: a neon grid the whole game is lying on, which bends.
 *
 * Anything that blows up sends a ring through it, and the ship leans on it a
 * little wherever it goes, so the floor tells you what just happened even
 * when it happened behind you. Nothing is simulated: each ring is a bump at a
 * known distance after a known time, and a grid point asks every ring where
 * that puts it. So there is no state to blow up, a resize costs nothing, and
 * because the asking goes the short way round (`gap`) a ring that leaves by
 * the right comes in on the left like everything else.
 */
interface Ring {
  x: number
  y: number
  age: number
  power: number
}

export interface Sheet {
  rings: Ring[]
}

const RING_SPEED = 135
const RING_WIDTH = 17
const RING_LIFE = 1.5
const MAX_RINGS = 10
/** Field units between lines, and points along a line per gap between lines. */
const CELL = 21
const FINE = 2

export const makeSheet = (): Sheet => ({ rings: [] })

export function ring(sheet: Sheet, x: number, y: number, power: number) {
  sheet.rings.push({ x, y, age: 0, power })
  if (sheet.rings.length > MAX_RINGS) sheet.rings.shift()
}

export function moveSheet(sheet: Sheet, dt: number) {
  for (const r of sheet.rings) r.age += dt
  sheet.rings = sheet.rings.filter(r => r.age < RING_LIFE)
}

export function drawSheet(
  ctx: CanvasRenderingContext2D,
  sheet: Sheet,
  field: Field,
  well: { x: number; y: number } | null,
  pulse: number,
) {
  const cols = Math.round(field.w / CELL)
  const rows = Math.round(field.h / CELL)
  const nx = cols * FINE
  const ny = rows * FINE
  const px = new Float32Array((nx + 1) * (ny + 1))
  const py = new Float32Array((nx + 1) * (ny + 1))

  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const x = (i / nx) * field.w
      const y = (j / ny) * field.h
      let ox = 0
      let oy = 0
      for (const r of sheet.rings) {
        const dx = gap(r.x, x, field.w)
        const dy = gap(r.y, y, field.h)
        const d = Math.hypot(dx, dy) || 1
        const off = (d - r.age * RING_SPEED) / RING_WIDTH
        if (off > 3 || off < -3) continue
        const push = (r.power * Math.exp(-off * off) * (1 - r.age / RING_LIFE) ** 2) / d
        ox += dx * push
        oy += dy * push
      }
      if (well) {
        const dx = gap(well.x, x, field.w)
        const dy = gap(well.y, y, field.h)
        const pull = 0.28 * Math.exp(-(dx * dx + dy * dy) / 900)
        ox -= dx * pull
        oy -= dy * pull
      }
      const at = j * (nx + 1) + i
      px[at] = x + ox
      py[at] = y + oy
    }
  }

  const lines = new Path2D()
  for (let j = 0; j <= ny; j += FINE) {
    for (let i = 0; i <= nx; i++) {
      const at = j * (nx + 1) + i
      if (i === 0) lines.moveTo(px[at], py[at])
      else lines.lineTo(px[at], py[at])
    }
  }
  for (let i = 0; i <= nx; i += FINE) {
    for (let j = 0; j <= ny; j++) {
      const at = j * (nx + 1) + i
      if (j === 0) lines.moveTo(px[at], py[at])
      else lines.lineTo(px[at], py[at])
    }
  }

  const paint = ctx.createLinearGradient(0, 0, field.w, field.h)
  paint.addColorStop(0, INK.aqua)
  paint.addColorStop(0.5, INK.lilac)
  paint.addColorStop(1, INK.hot)
  ctx.strokeStyle = paint
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineWidth = 2
  ctx.globalAlpha = 0.05 + pulse * 0.05
  ctx.stroke(lines)
  ctx.lineWidth = 0.45
  ctx.globalAlpha = 0.24 + pulse * 0.16
  ctx.stroke(lines)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}
