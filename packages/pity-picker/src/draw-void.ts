import { NEON, VOID, hsl } from './palette'
import type { View } from './view'

/**
 * The room around the maze: a hyperwave sunset that is not there.
 *
 * Back to front: a sky from black to violet to pink, stars, a sun cut into
 * slices that widen toward the horizon, a wireframe ridge, and a floor grid
 * rushing toward you. The maze floats over the middle of it as a hologram
 * (./draw-maze), so on a phone this is a rim of sunset round the board and on a
 * monitor it is most of the picture.
 *
 * Cheap on purpose - a few dozen lines and one gradient a frame - because it
 * is drawn every frame under everything else.
 */

export interface Sky {
  stars: { x: number; y: number; r: number; phase: number }[]
  ridge: number[]
}

export function makeSky(): Sky {
  let s = 7
  const r = () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
  return {
    stars: Array.from({ length: 110 }, () => ({ x: r(), y: r(), r: 0.4 + r() * 1.3, phase: r() * Math.PI * 2 })),
    ridge: Array.from({ length: 25 }, (_, i) => 0.25 + r() * 0.75 * Math.sin((i / 24) * Math.PI) ** 0.6),
  }
}

export function drawVoid(ctx: CanvasRenderingContext2D, v: View, sky: Sky, t: number): void {
  const { w, h } = v
  const horizon = Math.round(h * 0.62)

  const air = ctx.createLinearGradient(0, 0, 0, horizon)
  air.addColorStop(0, VOID.zenith)
  air.addColorStop(0.55, VOID.high)
  air.addColorStop(1, VOID.horizon)
  ctx.fillStyle = air
  ctx.fillRect(0, 0, w, horizon)

  for (const star of sky.stars) {
    const y = star.y * horizon * 0.8
    ctx.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.7 + star.phase)) * (1 - y / horizon)
    ctx.fillStyle = '#fff'
    ctx.fillRect(star.x * w, y, star.r, star.r)
  }
  ctx.globalAlpha = 1

  // The sun, sliced.
  const radius = Math.min(w, h) * 0.24
  const cx = w / 2
  const cy = horizon - radius * 0.32
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.clip()
  const sun = ctx.createLinearGradient(0, cy - radius, 0, cy + radius)
  sun.addColorStop(0, NEON.sun)
  sun.addColorStop(0.45, NEON.glow)
  sun.addColorStop(1, '#ff2fa8')
  ctx.fillStyle = sun
  const slice = radius / 9
  for (let y = cy - radius; y < cy + radius; y += slice) {
    const below = (y - (cy - radius * 0.1)) / radius
    const gapH = below > 0 ? slice * Math.min(0.75, below * 0.9) : 0
    ctx.fillRect(cx - radius, y, radius * 2, slice - gapH)
  }
  ctx.restore()
  const halo = ctx.createRadialGradient(cx, cy, radius * 0.6, cx, cy, radius * 1.9)
  halo.addColorStop(0, 'rgba(255, 120, 170, 0.35)')
  halo.addColorStop(1, 'rgba(255, 60, 160, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, w, horizon)

  // A wireframe ridge along the horizon.
  ctx.beginPath()
  const step = w / (sky.ridge.length - 1)
  ctx.moveTo(0, horizon)
  sky.ridge.forEach((peak, i) => ctx.lineTo(i * step, horizon - peak * h * 0.09))
  ctx.lineTo(w, horizon)
  ctx.closePath()
  ctx.fillStyle = VOID.deep
  ctx.fill()
  ctx.strokeStyle = hsl(190, 70, 0.7)
  ctx.lineWidth = 1
  ctx.stroke()

  // The floor, and its grid coming at you.
  const floor = ctx.createLinearGradient(0, horizon, 0, h)
  floor.addColorStop(0, '#2a0838')
  floor.addColorStop(1, VOID.floor)
  ctx.fillStyle = floor
  ctx.fillRect(0, horizon, w, h - horizon)

  ctx.strokeStyle = NEON.pink
  ctx.lineWidth = 1.2
  ctx.shadowColor = NEON.pink
  ctx.shadowBlur = 6
  ctx.beginPath()
  const spread = w * 0.11
  for (let i = -14; i <= 14; i += 1) {
    ctx.moveTo(cx + i * spread * 0.12, horizon)
    ctx.lineTo(cx + i * spread * 1.6, h)
  }
  const rows = 12
  const scroll = (t * 0.45) % 1
  for (let k = 0; k < rows; k += 1) {
    const depth = (k + scroll) / rows
    const y = horizon + (h - horizon) * depth ** 2.3
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
  }
  ctx.globalAlpha = 0.55
  ctx.stroke()
  ctx.globalAlpha = 1
  ctx.shadowBlur = 0
}
