import { laneRect, type View } from './view'

/**
 * The room around the lane: a hologram of a bowling alley that is not there.
 *
 * Four layers, back to front: a near-black violet floor; a perspective grid
 * running off to a horizon behind the pins; two foil panels either side of the
 * lane whose rainbow slides with the pointer the way a foil trading card
 * slides when you tilt it; and a scatter of shards and sparkles drifting in
 * front. The scanlines on top are CSS (see bowling.module.css), because a
 * repeating gradient the compositor draws once is cheaper than redrawing them
 * every frame.
 *
 * All of it is drawn in screen pixels. Nothing here knows about pins.
 */

interface Star {
  x: number
  y: number
  r: number
  hue: number
  phase: number
}

interface Shard {
  x: number
  y: number
  size: number
  sides: number
  spin: number
  drift: number
  hue: number
}

export interface Holo {
  stars: Star[]
  shards: Shard[]
}

/** A seeded scatter, so the room is the same room every visit. */
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

export function makeHolo(): Holo {
  const r = rng(7)
  return {
    stars: Array.from({ length: 90 }, () => ({
      x: r(), y: r(), r: 0.4 + r() * 1.4, hue: r() * 360, phase: r() * Math.PI * 2,
    })),
    shards: Array.from({ length: 9 }, () => ({
      x: r(), y: r(), size: 18 + r() * 46, sides: 3 + Math.floor(r() * 4),
      spin: (r() - 0.5) * 0.5, drift: 0.004 + r() * 0.01, hue: r() * 360,
    })),
  }
}

const hsl = (h: number, s: number, l: number, a = 1) => `hsla(${h % 360}, ${s}%, ${l}%, ${a})`

function floor(ctx: CanvasRenderingContext2D, v: View, t: number) {
  const g = ctx.createLinearGradient(0, 0, 0, v.h)
  g.addColorStop(0, '#0b0620')
  g.addColorStop(0.55, '#07041a')
  g.addColorStop(1, '#120526')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, v.w, v.h)

  // A slow bloom of colour behind everything, so the black is never flat.
  const bloom = ctx.createRadialGradient(v.w / 2, v.h * 0.15, 0, v.w / 2, v.h * 0.15, Math.max(v.w, v.h) * 0.8)
  bloom.addColorStop(0, hsl(280 + Math.sin(t * 0.2) * 40, 90, 45, 0.28))
  bloom.addColorStop(0.5, hsl(200 + Math.sin(t * 0.13) * 40, 90, 40, 0.08))
  bloom.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = bloom
  ctx.fillRect(0, 0, v.w, v.h)
}

function grid(ctx: CanvasRenderingContext2D, v: View, t: number) {
  const hx = v.w / 2
  const hy = v.h * 0.12
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineWidth = 1

  // Rays from the horizon.
  const rays = 28
  for (let i = 0; i <= rays; i++) {
    const k = i / rays
    const x = -v.w * 0.6 + k * v.w * 2.2
    const g = ctx.createLinearGradient(hx, hy, x, v.h)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(1, hsl(180 + k * 160 + t * 20, 100, 60, 0.22))
    ctx.strokeStyle = g
    ctx.beginPath()
    ctx.moveTo(hx, hy)
    ctx.lineTo(x, v.h)
    ctx.stroke()
  }

  // Cross lines rushing toward you, closer together near the horizon.
  const lines = 16
  for (let i = 0; i < lines; i++) {
    const z = ((i + t * 0.35) % lines) / lines
    const y = hy + (v.h - hy) * z * z
    ctx.strokeStyle = hsl(300 - z * 120 + t * 20, 100, 65, 0.05 + z * 0.22)
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(v.w, y)
    ctx.stroke()
  }
  ctx.restore()
}

/**
 * A foil panel. The rainbow is a gradient whose axis turns and slides with
 * the pointer and with time, laid over a darker base with 'screen', and a
 * narrow white sheen band crossing it - the band is what sells it as foil
 * rather than as a rainbow painted on a wall.
 */
function foil(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  t: number, tilt: { x: number; y: number }, flip: number,
) {
  if (w < 24 || h < 24) return
  const radius = Math.min(28, w * 0.12)
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, radius)
  ctx.clip()

  ctx.fillStyle = 'rgba(20, 10, 40, 0.55)'
  ctx.fillRect(x, y, w, h)

  const turn = 0.6 + tilt.x * 0.5 * flip + Math.sin(t * 0.3) * 0.2
  const slide = (tilt.y * 0.3 + t * 0.05) % 1
  const len = Math.hypot(w, h)
  const gx = Math.cos(turn) * len
  const gy = Math.sin(turn) * len
  const cx = x + w / 2
  const cy = y + h / 2
  const g = ctx.createLinearGradient(cx - gx, cy - gy, cx + gx, cy + gy)
  for (let i = 0; i <= 12; i++) {
    const k = i / 12
    g.addColorStop(k, hsl(360 * ((k * 3 + slide) % 1), 100, 65, 0.32))
  }
  ctx.globalCompositeOperation = 'screen'
  ctx.fillStyle = g
  ctx.fillRect(x, y, w, h)

  // The sheen.
  const band = ((t * 0.12 + tilt.x * 0.4 * flip) % 1.6) - 0.3
  const sx = x + band * w * 1.6
  const sheen = ctx.createLinearGradient(sx - w * 0.4, y, sx + w * 0.4, y + h * 0.3)
  sheen.addColorStop(0, 'rgba(255,255,255,0)')
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.22)')
  sheen.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = sheen
  ctx.fillRect(x, y, w, h)

  // Fine diffraction lines.
  ctx.globalCompositeOperation = 'lighter'
  ctx.strokeStyle = 'rgba(255,255,255,0.035)'
  ctx.lineWidth = 1
  for (let i = -h; i < w; i += 7) {
    ctx.beginPath()
    ctx.moveTo(x + i, y)
    ctx.lineTo(x + i + h, y + h)
    ctx.stroke()
  }
  ctx.restore()

  ctx.save()
  ctx.lineWidth = 1.5
  const edge = ctx.createLinearGradient(x, y, x + w, y + h)
  edge.addColorStop(0, hsl(t * 40, 100, 70, 0.7))
  edge.addColorStop(0.5, hsl(t * 40 + 120, 100, 70, 0.7))
  edge.addColorStop(1, hsl(t * 40 + 240, 100, 70, 0.7))
  ctx.strokeStyle = edge
  ctx.beginPath()
  ctx.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, radius)
  ctx.stroke()
  ctx.restore()
}

function shards(ctx: CanvasRenderingContext2D, v: View, holo: Holo, t: number, keep: [number, number, number, number]) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (const s of holo.shards) {
    const x = s.x * v.w
    const y = (((s.y - t * s.drift) % 1) + 1) % 1 * (v.h + 120) - 60
    // Never over the lane: the shot is the one thing that must stay legible.
    const pad = s.size
    if (x > keep[0] - pad && x < keep[2] + pad && y > keep[1] - pad && y < keep[3] + pad) continue
    ctx.translate(x, y)
    ctx.rotate(t * s.spin)
    ctx.beginPath()
    for (let i = 0; i < s.sides; i++) {
      const a = (i / s.sides) * Math.PI * 2
      ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * s.size, Math.sin(a) * s.size)
    }
    ctx.closePath()
    const g = ctx.createLinearGradient(-s.size, -s.size, s.size, s.size)
    g.addColorStop(0, hsl(s.hue + t * 30, 100, 60, 0.16))
    g.addColorStop(1, hsl(s.hue + t * 30 + 140, 100, 60, 0.04))
    ctx.fillStyle = g
    ctx.fill()
    ctx.strokeStyle = hsl(s.hue + t * 30, 100, 75, 0.4)
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0)
  }
  ctx.restore()
}

function sparkles(ctx: CanvasRenderingContext2D, v: View, holo: Holo, t: number) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (const s of holo.stars) {
    const a = 0.5 + 0.5 * Math.sin(t * 2.2 + s.phase)
    if (a < 0.15) continue
    ctx.fillStyle = hsl(s.hue + t * 50, 100, 80, a * 0.8)
    ctx.beginPath()
    ctx.arc(s.x * v.w, s.y * v.h, s.r * (0.6 + a * 0.6), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

/** A rainbow glow hugging the lane, so it floats in the room rather than sitting on it. */
function halo(ctx: CanvasRenderingContext2D, rect: [number, number, number, number], t: number) {
  const [l, top, r, b] = rect
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 3; i >= 1; i--) {
    const pad = i * 7
    const g = ctx.createLinearGradient(0, top, 0, b)
    for (let k = 0; k <= 6; k++) g.addColorStop(k / 6, hsl(k * 60 + t * 60, 100, 60, 0.07 * (4 - i)))
    ctx.strokeStyle = g
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.roundRect(l - pad, top - pad, r - l + pad * 2, b - top + pad * 2, 10 + pad)
    ctx.stroke()
  }
  ctx.restore()
}

export function drawHolo(ctx: CanvasRenderingContext2D, v: View, holo: Holo, t: number, tilt: { x: number; y: number }) {
  floor(ctx, v, t)
  grid(ctx, v, t)
  const rect = laneRect(v)
  const gap = 26
  if (v.turned) {
    // Lane lying down: a panel above it and one below, in whatever room is left.
    const left = rect[0] + 40
    const width = rect[2] - rect[0] - 80
    const above = Math.min(rect[1] - gap - 108, 220)
    const below = Math.min(v.h - rect[3] - gap * 2, 220)
    foil(ctx, left, rect[1] - gap - above, width, above, t, tilt, 1)
    foil(ctx, left, rect[3] + gap, width, below, t, tilt, -1)
  } else {
    const panelW = Math.min(rect[0] - gap * 2, 360)
    const top = Math.max(rect[1] + 20, 90)
    const h = Math.min(rect[3] - top - 20, 560)
    foil(ctx, rect[0] - gap - panelW, top, panelW, h, t, tilt, 1)
    foil(ctx, rect[2] + gap, top, panelW, h, t, tilt, -1)
  }
  shards(ctx, v, holo, t, rect)
  sparkles(ctx, v, holo, t)
  halo(ctx, rect, t)
}
