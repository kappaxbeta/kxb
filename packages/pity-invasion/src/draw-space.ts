import { FIELD_H, FIELD_W, HORIZON_Y } from './field'
import { FLOOR, INK, SKY, SUN } from './palette'
import type { View } from './view'

/**
 * The world behind the board, drawn to the whole screen in CSS pixels.
 *
 * A hyperwave postcard: stars falling past (they streak into warp lines
 * between waves), a striped sun sitting on the horizon behind the shields,
 * wireframe hills either side, and a neon grid floor rolling toward you
 * under the cannon. Then, last of all and over everything, a faint rainbow
 * sheen that slides with the pointer - the hologram.
 *
 * The horizon is the board's own (`HORIZON_Y`), so however the board is
 * scaled, the cannon flies over the floor and the aliens over the sky.
 */

export interface Space {
  stars: { x: number; y: number; z: number }[]
  hills: number[]
}

export function makeSpace(): Space {
  const stars = Array.from({ length: 160 }, () => ({ x: Math.random(), y: Math.random(), z: 0.25 + Math.random() * 0.75 }))
  // A fixed ridge: deterministic, so it never jumps on a resize.
  const hills = Array.from({ length: 33 }, (_, i) => {
    const t = i / 32
    return 0.35 + 0.3 * Math.sin(t * 9.1) * Math.sin(t * 3.7 + 1) + 0.25 * Math.sin(t * 23.3) ** 2
  })
  return { stars, hills }
}

export function moveSpace(space: Space, dt: number, warp: number) {
  for (const s of space.stars) {
    s.y += dt * (0.012 + warp * 1.4) * s.z
    if (s.y > 1) {
      s.y -= 1
      s.x = Math.random()
    }
  }
}

export function drawSpace(ctx: CanvasRenderingContext2D, v: View, space: Space, clock: number, warp: number) {
  const { w, h } = v
  const horizon = Math.round(v.oy + HORIZON_Y * v.s)
  const boardW = FIELD_W * v.s
  const cx = w / 2

  // Sky. Kept as an object: the sun's stripes are cut with the same paint.
  const sky = ctx.createLinearGradient(0, 0, 0, horizon)
  sky.addColorStop(0, SKY[0])
  sky.addColorStop(0.45, SKY[1])
  sky.addColorStop(0.8, SKY[2])
  sky.addColorStop(1, SKY[3])
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, horizon)

  // Stars, streaking when warp is up.
  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = 'rgba(200, 240, 255, 0.8)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (const s of space.stars) {
    const x = s.x * w
    const y = s.y * horizon
    const twinkle = 0.5 + 0.5 * Math.sin(clock * 3 + s.x * 40)
    ctx.globalAlpha = (0.25 + 0.6 * s.z) * (0.6 + 0.4 * twinkle)
    if (warp > 0.05) {
      ctx.moveTo(x, y)
      ctx.lineTo(x, y - warp * 60 * s.z)
    } else {
      const r = s.z * 1.5
      ctx.fillRect(x, y, r, r)
    }
  }
  ctx.globalAlpha = 1
  if (warp > 0.05) ctx.stroke()

  // The sun: a glow, a gradient disc, and stripes cut in sky that drift down.
  // Big enough to be the picture, low enough that most of the formation
  // marches over sky rather than over the sun's face.
  const r = Math.min(boardW * 0.36, horizon * 0.36, w * 0.3)
  const sunY = horizon - r * 0.22
  const halo = ctx.createRadialGradient(cx, sunY, r * 0.6, cx, sunY, r * 2.2)
  halo.addColorStop(0, 'rgba(255, 90, 170, 0.35)')
  halo.addColorStop(1, 'rgba(255, 90, 170, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(cx - r * 2.2, sunY - r * 2.2, r * 4.4, horizon - (sunY - r * 2.2))

  const face = ctx.createLinearGradient(0, sunY - r, 0, sunY + r)
  SUN.forEach((c, i) => face.addColorStop(i / (SUN.length - 1), c))
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, w, horizon)
  ctx.clip()
  ctx.fillStyle = face
  ctx.beginPath()
  ctx.arc(cx, sunY, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = sky
  const band = r * 0.16
  const drift = (clock * band * 0.35) % band
  for (let y = sunY + drift; y < sunY + r; y += band) {
    const depth = (y - sunY) / r
    if (depth < 0) continue
    ctx.fillRect(cx - r, y, r * 2, Math.max(1, band * depth * 0.55))
  }
  ctx.restore()

  // Wireframe hills either side of the sun.
  const ridge = (from: number, to: number) => {
    ctx.beginPath()
    ctx.moveTo(from, horizon)
    space.hills.forEach((k, i) => {
      const x = from + ((to - from) * i) / (space.hills.length - 1)
      const edge = Math.min(i, space.hills.length - 1 - i) / 6
      ctx.lineTo(x, horizon - k * Math.min(1, edge) * Math.min(horizon * 0.22, 120))
    })
    ctx.lineTo(to, horizon)
  }
  ctx.fillStyle = 'rgba(10, 2, 32, 0.92)'
  ctx.strokeStyle = INK.cyan
  ctx.lineWidth = 1.2
  ctx.shadowColor = INK.cyan
  ctx.shadowBlur = 8
  for (const [a, b] of [
    [-w * 0.05, cx - r * 0.7],
    [cx + r * 0.7, w * 1.05],
  ]) {
    ridge(a, b)
    ctx.fill()
    ctx.stroke()
  }

  // Floor.
  ctx.shadowBlur = 0
  ctx.fillStyle = FLOOR
  ctx.fillRect(0, horizon, w, h - horizon)
  const deep = h - horizon
  ctx.strokeStyle = INK.pink
  ctx.lineWidth = 1.3
  ctx.shadowColor = INK.pink
  ctx.shadowBlur = 10
  ctx.beginPath()
  // Rungs: evenly spaced in depth, so they crowd toward the horizon and roll toward you.
  const roll = (clock * (0.9 + warp * 6)) % 1
  for (let n = 0; n < 24; n++) {
    const z = 24 - n - roll
    if (z < 0.6) continue
    const y = horizon + deep * (0.9 / z)
    if (y > h) continue
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
  }
  // Rails, all running to one point on the horizon.
  const spacing = Math.max(boardW / 7, 28)
  const count = Math.ceil(w / spacing) + 4
  for (let i = -count; i <= count; i++) {
    ctx.moveTo(cx + i * spacing * 0.05, horizon)
    ctx.lineTo(cx + i * spacing * 1.9, h + deep * 0.2)
  }
  ctx.stroke()
  ctx.shadowBlur = 0

  // The horizon itself, hot.
  const line = ctx.createLinearGradient(0, 0, w, 0)
  line.addColorStop(0, 'rgba(54, 230, 255, 0)')
  line.addColorStop(0.5, '#ffffff')
  line.addColorStop(1, 'rgba(255, 63, 210, 0)')
  ctx.fillStyle = line
  ctx.fillRect(0, horizon - 1, w, 2)

  // The board's edges, where there is sky either side of it: a projector's rails.
  if (w - boardW > 24) {
    const top = v.oy
    const bottom = v.oy + FIELD_H * v.s
    const rail = ctx.createLinearGradient(0, top, 0, bottom)
    rail.addColorStop(0, 'rgba(54, 230, 255, 0)')
    rail.addColorStop(0.3, 'rgba(54, 230, 255, 0.35)')
    rail.addColorStop(0.7, 'rgba(255, 63, 210, 0.35)')
    rail.addColorStop(1, 'rgba(255, 63, 210, 0)')
    ctx.fillStyle = rail
    ctx.fillRect(v.ox - 2, top, 1, bottom - top)
    ctx.fillRect(v.ox + boardW + 1, top, 1, bottom - top)
  }
}

/** The hologram: a slow rainbow sheen over the whole picture, leaning with the pointer. */
export function drawSheen(ctx: CanvasRenderingContext2D, v: View, clock: number, tilt: { x: number; y: number }) {
  const { w, h } = v
  const shift = (clock * 0.05 + tilt.x * 0.25 + tilt.y * 0.15) % 1
  const g = ctx.createLinearGradient(0, 0, w, h)
  for (let i = 0; i <= 6; i++) {
    const t = i / 6
    g.addColorStop(t, `hsla(${(t + shift) * 360}, 100%, 60%, ${i % 2 ? 0.07 : 0.02})`)
  }
  ctx.globalCompositeOperation = 'screen'
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'source-over'
}
