import type { Field } from './field'

/**
 * Sparks, shards and floating numbers: what an event looks like for a second.
 *
 * Pure decoration in field units, fed by the engine from the game's events
 * and never read back by the rules. A shard is a piece of the actual outline
 * that broke - a rock's edge, a side of the ship - tumbling away, so what
 * flies apart is the thing that was there and not a generic puff.
 */
interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  color: string
}

interface Shard extends Spark {
  angle: number
  spin: number
  /** Half its length. */
  half: number
}

interface Label {
  x: number
  y: number
  text: string
  life: number
  color: string
}

export interface Fx {
  sparks: Spark[]
  shards: Shard[]
  labels: Label[]
}

export const makeFx = (): Fx => ({ sparks: [], shards: [], labels: [] })

export function burst(fx: Fx, x: number, y: number, colors: readonly string[], count: number, speed: number) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2
    const v = speed * (0.25 + Math.random())
    const max = 0.3 + Math.random() * 0.6
    fx.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: max, max, color: colors[i % colors.length] })
  }
}

/** An edge, from `a` to `b` around (x, y), let go of. */
export function shard(
  fx: Fx,
  x: number,
  y: number,
  a: { x: number; y: number },
  b: { x: number; y: number },
  color: string,
  speed: number,
  max: number,
) {
  const mx = (a.x + b.x) / 2
  const my = (a.y + b.y) / 2
  const out = Math.hypot(mx, my) || 1
  const v = speed * (0.6 + Math.random() * 0.8)
  fx.shards.push({
    x: x + mx,
    y: y + my,
    vx: (mx / out) * v,
    vy: (my / out) * v,
    life: max,
    max,
    color,
    angle: Math.atan2(b.y - a.y, b.x - a.x),
    spin: (Math.random() - 0.5) * 7,
    half: Math.hypot(b.x - a.x, b.y - a.y) / 2,
  })
}

export function label(fx: Fx, x: number, y: number, text: string, color: string) {
  fx.labels.push({ x, y, text, life: 1, color })
}

export function moveFx(fx: Fx, dt: number) {
  const slow = Math.exp(-1.8 * dt)
  for (const s of [...fx.sparks, ...fx.shards]) {
    s.x += s.vx * dt
    s.y += s.vy * dt
    s.vx *= slow
    s.vy *= slow
    s.life -= dt
  }
  for (const s of fx.shards) s.angle += s.spin * dt
  for (const l of fx.labels) {
    l.y -= 12 * dt
    l.life -= dt
  }
  fx.sparks = fx.sparks.filter(s => s.life > 0)
  fx.shards = fx.shards.filter(s => s.life > 0)
  fx.labels = fx.labels.filter(l => l.life > 0)
}

export function drawFx(ctx: CanvasRenderingContext2D, fx: Fx, field: Field, font: string) {
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  ctx.lineWidth = 0.9
  for (const s of fx.sparks) {
    ctx.globalAlpha = Math.min(1, (s.life / s.max) * 1.4)
    ctx.strokeStyle = s.color
    ctx.beginPath()
    ctx.moveTo(s.x, s.y)
    ctx.lineTo(s.x - s.vx * 0.05, s.y - s.vy * 0.05)
    ctx.stroke()
  }
  for (const s of fx.shards) {
    const dx = Math.cos(s.angle) * s.half
    const dy = Math.sin(s.angle) * s.half
    ctx.strokeStyle = s.color
    for (const [wide, faint] of [
      [3.4, 0.25],
      [1.1, 1],
    ]) {
      ctx.globalAlpha = (s.life / s.max) * faint
      ctx.lineWidth = wide
      ctx.beginPath()
      ctx.moveTo(s.x - dx, s.y - dy)
      ctx.lineTo(s.x + dx, s.y + dy)
      ctx.stroke()
    }
  }
  ctx.globalCompositeOperation = 'source-over'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `9px ${font}`
  for (const l of fx.labels) {
    ctx.globalAlpha = Math.min(1, l.life * 2)
    ctx.fillStyle = l.color
    ctx.fillText(l.text, Math.max(12, Math.min(field.w - 12, l.x)), Math.max(10, l.y))
  }
  ctx.globalAlpha = 1
}
