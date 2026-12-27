import { INK, SKY, SUN } from './palette'
import type { View } from './view'

/**
 * What is behind the field, drawn to the whole screen in CSS pixels: indigo,
 * stars that slide against the way you are flying, and the sun.
 *
 * The sun is half-lit on purpose. It is the picture on the poster, but rocks
 * cross it all day long, and a bright one would eat them.
 */
export interface Sky {
  stars: { x: number; y: number; z: number }[]
  /** How far the ship has flown, in CSS pixels: the parallax. */
  driftX: number
  driftY: number
}

export function makeSky(): Sky {
  return {
    stars: Array.from({ length: 150 }, () => ({ x: Math.random(), y: Math.random(), z: 0.2 + Math.random() * 0.8 })),
    driftX: 0,
    driftY: 0,
  }
}

const around = (v: number, size: number) => ((v % size) + size) % size

export function drawSky(ctx: CanvasRenderingContext2D, v: View, sky: Sky, clock: number, urgency: number) {
  const { w, h } = v
  const paint = ctx.createLinearGradient(0, 0, 0, h)
  SKY.forEach((c, i) => paint.addColorStop(i / (SKY.length - 1), c))
  ctx.fillStyle = paint
  ctx.fillRect(0, 0, w, h)

  ctx.fillStyle = '#ffffff'
  for (const s of sky.stars) {
    const twinkle = 0.6 + 0.4 * Math.sin(clock * 2.5 + s.x * 50)
    ctx.globalAlpha = (0.2 + 0.55 * s.z) * twinkle
    const r = 0.6 + s.z * 1.1
    ctx.fillRect(around(s.x * w - sky.driftX * s.z, w), around(s.y * h - sky.driftY * s.z, h), r, r)
  }
  ctx.globalAlpha = 1
  drawSun(ctx, v, clock, urgency)
}

function drawSun(ctx: CanvasRenderingContext2D, v: View, clock: number, urgency: number) {
  const { w, h } = v
  const r = Math.min(w * 0.4, h * 0.34)
  const x = w / 2 - Math.sin(clock * 0.05) * w * 0.015
  const y = h * 0.52

  const halo = ctx.createRadialGradient(x, y, r * 0.7, x, y, r * 2)
  halo.addColorStop(0, 'rgba(255, 94, 190, 0.26)')
  halo.addColorStop(1, 'rgba(255, 94, 190, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4)

  const face = ctx.createLinearGradient(0, y - r, 0, y + r)
  SUN.forEach((c, i) => face.addColorStop(i / (SUN.length - 1), c))
  ctx.save()
  // One clip of slats rather than a disc with slats painted over it: the gaps show the real sky, stars and all.
  ctx.beginPath()
  ctx.rect(x - r, y - r, r * 2, r)
  const band = r * 0.17
  const drift = (clock * band * 0.3) % band
  for (let top = y + drift - band; top < y + r; top += band) {
    const depth = Math.max(0, (top + band - y) / r)
    const solid = band * (1 - Math.min(0.78, depth * 0.72))
    const from = Math.max(top, y)
    if (top + solid > from) ctx.rect(x - r, from, r * 2, top + solid - from)
  }
  ctx.clip()
  ctx.globalAlpha = 0.62 + urgency * 0.12
  ctx.fillStyle = face
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // A hairline round it, aqua one side and pink the other, like a badly tracked tape.
  ctx.lineWidth = 1
  ctx.globalAlpha = 0.4
  for (const [ink, off] of [
    [INK.aqua, -2],
    [INK.pink, 2],
  ] as const) {
    ctx.strokeStyle = ink
    ctx.beginPath()
    ctx.arc(x + off, y, r + 3, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}
