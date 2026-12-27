import { inView, type View } from './camera'
import { neon } from './neon'
import { INK, SKY, SUN } from './palette'

/**
 * Everything above the water: a sky, stars that come out as it darkens, a
 * wire mountain range, and the sun - which is the clock. `light` is how much
 * of the day is left, 1 to 0, and at 0 the last slat is under.
 */
export interface Sky {
  stars: { x: number; y: number; z: number }[]
  ridge: number[]
}

export function makeSky(): Sky {
  return {
    stars: Array.from({ length: 110 }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7 })),
    // High at the edges and low in the middle, where the sun goes down.
    ridge: Array.from({ length: 19 }, (_, i) => {
      const edge = Math.abs(i / 18 - 0.6) * 1.9
      return (i % 2 ? 0.5 : 1) * Math.min(1, edge) * (0.6 + Math.random() * 0.5)
    }),
  }
}

export const sunRadius = (v: View) => Math.min(v.sea.w * 0.24, v.sea.h * 0.27)
export const sunX = (v: View) => v.sea.w * 0.62

export function drawSky(ctx: CanvasRenderingContext2D, v: View, sky: Sky, light: number, clock: number) {
  if (!inView(v, -Infinity, 4)) return
  const { w, h } = v.sea
  const paint = ctx.createLinearGradient(0, -h * 0.6, 0, 0)
  SKY.forEach((c, i) => paint.addColorStop(i / (SKY.length - 1), c))
  ctx.fillStyle = paint
  ctx.fillRect(-20, -h, w + 40, h + 6)
  // Evening is the same sky with the lights going off.
  ctx.fillStyle = INK.night
  ctx.globalAlpha = 0.62 * (1 - light) ** 1.5
  ctx.fillRect(-20, -h, w + 40, h + 6)

  ctx.fillStyle = '#ffffff'
  for (const s of sky.stars) {
    const y = -h * 0.62 * (0.25 + 0.75 * s.y)
    const high = Math.min(1, -y / (h * 0.4))
    ctx.globalAlpha = s.z * high * (0.25 + 0.75 * (1 - light)) * (0.65 + 0.35 * Math.sin(clock * 2.2 + s.x * 60))
    const r = 0.4 + s.z * 0.5
    ctx.fillRect(s.x * w, y, r, r)
  }
  ctx.globalAlpha = 1

  drawSun(ctx, v, light, clock)
  drawClouds(ctx, v, light, clock)
  drawRidge(ctx, v, sky)
}

function drawSun(ctx: CanvasRenderingContext2D, v: View, light: number, clock: number) {
  const r = sunRadius(v)
  const x = sunX(v)
  const y = r * (1.02 - 2.12 * light)

  const halo = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 2.4)
  halo.addColorStop(0, 'rgba(255, 130, 170, 0.5)')
  halo.addColorStop(1, 'rgba(255, 94, 190, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(x - r * 2.4, -r * 4.6, r * 4.8, r * 4.7)

  const face = ctx.createLinearGradient(0, y - r, 0, y + r)
  SUN.forEach((c, i) => face.addColorStop(i / (SUN.length - 1), c))
  ctx.save()
  // The slats are cut out of the clip, so what shows between them is the real sky.
  ctx.beginPath()
  ctx.rect(x - r, y - r, r * 2, r * 0.9)
  const band = r * 0.17
  const roll = (clock * band * 0.25) % band
  for (let top = y - r * 0.1 + roll - band; top < y + r; top += band) {
    const depth = Math.max(0, (top + band - y) / r)
    const solid = band * (1 - Math.min(0.75, 0.12 + depth * 0.66))
    const from = Math.max(top, y - r * 0.1)
    if (top + solid > from) ctx.rect(x - r, from, r * 2, top + solid - from)
  }
  ctx.clip()
  ctx.fillStyle = face
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/** Long flat ones, lit from below. */
function drawClouds(ctx: CanvasRenderingContext2D, v: View, light: number, clock: number) {
  const { w, h } = v.sea
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 6; i++) {
    const long = w * (0.16 + 0.05 * ((i * 7) % 4))
    const x = ((i * 0.37 * w + clock * (1 + (i % 3))) % (w + long * 2)) - long
    const y = -h * (0.1 + 0.055 * ((i * 5) % 6))
    const paint = ctx.createLinearGradient(x, 0, x + long, 0)
    paint.addColorStop(0, 'rgba(255, 113, 206, 0)')
    paint.addColorStop(0.5, `rgba(255, 140, 190, ${0.1 + 0.16 * light})`)
    paint.addColorStop(1, 'rgba(255, 113, 206, 0)')
    ctx.fillStyle = paint
    ctx.fillRect(x, y, long, 1.6)
    ctx.fillRect(x + long * 0.2, y + 3, long * 0.6, 1)
  }
  ctx.globalCompositeOperation = 'source-over'
}

function drawRidge(ctx: CanvasRenderingContext2D, v: View, sky: Sky) {
  const { w, h } = v.sea
  const tall = h * 0.14
  const at = (i: number) => ({ x: (i / (sky.ridge.length - 1)) * w, y: -2 - sky.ridge[i] * tall })
  const line = new Path2D()
  sky.ridge.forEach((_, i) => line.lineTo(at(i).x, at(i).y))
  const body = new Path2D(line)
  body.lineTo(w, 4)
  body.lineTo(0, 4)
  body.closePath()
  ctx.fillStyle = '#1b0a45'
  ctx.fill(body)
  // Facets: from every peak down to where its neighbours stand.
  const wire = new Path2D()
  sky.ridge.forEach((_, i) => {
    const p = at(i)
    for (const foot of [i - 0.5, i, i + 0.5]) {
      wire.moveTo(p.x, p.y)
      wire.lineTo((foot / (sky.ridge.length - 1)) * w, 2)
    }
  })
  ctx.strokeStyle = INK.lilac
  ctx.globalAlpha = 0.3
  ctx.lineWidth = 0.4
  ctx.stroke(wire)
  ctx.globalAlpha = 1
  neon(ctx, line, INK.lilac, 0.6, 0.8)
}

/** The one that jumps across the sun when a night went well. `t` runs 0 to 1. */
export function drawDolphin(ctx: CanvasRenderingContext2D, v: View, t: number) {
  const r = sunRadius(v)
  const x = sunX(v) + (t - 0.5) * r * 2.6
  const y = 6 - Math.sin(t * Math.PI) * r * 1.15
  ctx.save()
  ctx.beginPath()
  ctx.rect(-20, -v.sea.h, v.sea.w + 40, v.sea.h)
  ctx.clip()
  ctx.translate(x, y)
  ctx.rotate((t - 0.5) * 2)
  ctx.scale(r / 34, r / 34)
  const body = new Path2D('M20 2 Q15 -1 12 -4 Q4 -9 -5 -7 L-9 -13 Q-11 -8 -10 -5 Q-17 -1 -22 0 L-28 -5 Q-27 0 -25 2 Q-28 5 -27 9 L-20 4 Q-10 6 2 5 L-1 11 Q5 9 7 4 Q15 5 20 2 Z')
  ctx.fillStyle = INK.deep
  ctx.fill(body)
  neon(ctx, body, INK.aqua, 0.9)
  ctx.fillStyle = INK.ice
  ctx.fillRect(11, -2, 1.6, 1.6)
  ctx.restore()
}
