import { hsl } from './palette'
import { screenX, screenY, type View } from './view'

/**
 * The little things that fly about: shatter bursts, sparkles off a magnet
 * pickup, and floating score numbers. Kept by the engine, in tile space so a
 * resize does not strand them; nothing here touches the rules.
 */

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  hue: number
  size: number
}

interface Popup {
  x: number
  y: number
  text: string
  life: number
}

export interface Effects {
  particles: Particle[]
  popups: Popup[]
}

export const makeEffects = (): Effects => ({ particles: [], popups: [] })

export function burst(fx: Effects, x: number, y: number, count: number, speed: number, hue = Math.random() * 360) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2
    const v = speed * (0.3 + Math.random() * 0.7)
    const max = 0.5 + Math.random() * 0.8
    fx.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: max, max, hue: hue + i * 13, size: 0.08 + Math.random() * 0.14 })
  }
}

export function popup(fx: Effects, x: number, y: number, text: string) {
  fx.popups.push({ x, y, text, life: 1.1 })
}

export function updateEffects(fx: Effects, dt: number) {
  for (const p of fx.particles) {
    p.life -= dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vx *= 1 - dt * 2.2
    p.vy *= 1 - dt * 2.2
  }
  fx.particles = fx.particles.filter((p) => p.life > 0)
  for (const p of fx.popups) {
    p.life -= dt
    p.y -= dt * 0.9
  }
  fx.popups = fx.popups.filter((p) => p.life > 0)
}

export function drawEffects(ctx: CanvasRenderingContext2D, v: View, fx: Effects, font: string) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (const p of fx.particles) {
    const k = p.life / p.max
    const size = p.size * v.s * (0.5 + k)
    ctx.fillStyle = hsl(p.hue, 65, k)
    ctx.fillRect(screenX(v, p.x) - size / 2, screenY(v, p.y) - size / 2, size, size)
  }
  ctx.restore()
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `${Math.round(v.s * 0.85)}px ${font}`
  for (const p of fx.popups) {
    ctx.globalAlpha = Math.min(1, p.life * 2)
    ctx.fillStyle = '#12062e'
    ctx.fillText(p.text, screenX(v, p.x) + 1.5, screenY(v, p.y) + 1.5)
    ctx.fillStyle = '#fff36b'
    ctx.fillText(p.text, screenX(v, p.x), screenY(v, p.y))
  }
  ctx.restore()
}
