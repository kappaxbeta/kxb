/**
 * Sparks and floating numbers: what an event looks like for half a second.
 *
 * Pure decoration in field units, fed by the engine from the game's events
 * and never read back by the rules. A popped alien bursts into pixels of its
 * own hue; the prism leaves its value hanging where it was hit.
 */

export interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  hue: number
  size: number
}

export interface Label {
  x: number
  y: number
  text: string
  life: number
  hue: number
}

export interface Fx {
  sparks: Spark[]
  labels: Label[]
}

export const makeFx = (): Fx => ({ sparks: [], labels: [] })

export function burst(fx: Fx, x: number, y: number, hue: number, count: number, speed: number, spread = 360) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2
    const v = speed * (0.3 + Math.random() * 0.9)
    const life = 0.35 + Math.random() * 0.5
    fx.sparks.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life,
      max: life,
      hue: hue + (Math.random() - 0.5) * (spread / 4),
      size: Math.random() < 0.3 ? 2 : 1,
    })
  }
}

export function label(fx: Fx, x: number, y: number, text: string, hue: number) {
  fx.labels.push({ x, y, text, life: 1.2, hue })
}

export function moveFx(fx: Fx, dt: number) {
  for (const s of fx.sparks) {
    s.x += s.vx * dt
    s.y += s.vy * dt
    s.vx *= 1 - dt * 2.2
    s.vy = s.vy * (1 - dt * 2.2) + 30 * dt
    s.life -= dt
  }
  fx.sparks = fx.sparks.filter(s => s.life > 0)
  for (const l of fx.labels) {
    l.y -= 10 * dt
    l.life -= dt
  }
  fx.labels = fx.labels.filter(l => l.life > 0)
}

export function drawFx(ctx: CanvasRenderingContext2D, fx: Fx, font: string) {
  ctx.globalCompositeOperation = 'lighter'
  for (const s of fx.sparks) {
    ctx.globalAlpha = Math.min(1, (s.life / s.max) * 1.4)
    ctx.fillStyle = `hsl(${s.hue}, 100%, 65%)`
    ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size)
  }
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `9px ${font}`
  for (const l of fx.labels) {
    ctx.globalAlpha = Math.min(1, l.life * 2)
    ctx.fillStyle = `hsl(${l.hue}, 100%, 75%)`
    ctx.shadowColor = `hsl(${l.hue}, 100%, 60%)`
    ctx.shadowBlur = 6
    ctx.fillText(l.text, l.x, l.y)
  }
  ctx.shadowBlur = 0
  ctx.globalAlpha = 1
}
