/**
 * Drops, bubbles, sparks and floating numbers: what an event looks like for a
 * second. Pure decoration in sea units, fed from the game's events (./show)
 * and never read back by the rules.
 *
 * What they are made of decides how they move: a drop falls back, a bubble
 * goes up, a spark just goes out.
 */
type Stuff = 'drop' | 'bubble' | 'spark'

interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  color: string
  stuff: Stuff
}

interface Label {
  x: number
  y: number
  text: string
  life: number
  color: string
}

export interface Fx {
  bits: Bit[]
  labels: Label[]
}

export const makeFx = (): Fx => ({ bits: [], labels: [] })

export function burst(fx: Fx, x: number, y: number, colors: readonly string[], count: number, speed: number) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2
    const v = speed * (0.25 + Math.random())
    const max = 0.3 + Math.random() * 0.6
    fx.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: max, max, color: colors[i % colors.length], stuff: 'spark' })
  }
}

/** Water thrown up out of the surface. */
export function splash(fx: Fx, x: number, colors: readonly string[], count: number, speed: number) {
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.5
    const v = speed * (0.4 + Math.random() * 0.8)
    fx.bits.push({ x: x + (Math.random() - 0.5) * 8, y: -1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.2, max: 1.2, color: colors[i % colors.length], stuff: 'drop' })
  }
}

export function bubbles(fx: Fx, x: number, y: number, color: string, count: number) {
  for (let i = 0; i < count; i++) {
    const max = 0.8 + Math.random() * 1.2
    fx.bits.push({ x: x + (Math.random() - 0.5) * 12, y: y + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * 14, vy: -14 - Math.random() * 22, life: max, max, color, stuff: 'bubble' })
  }
}

export function label(fx: Fx, x: number, y: number, text: string, color: string) {
  fx.labels.push({ x, y, text, life: 1.3, color })
}

export function moveFx(fx: Fx, dt: number) {
  const slow = Math.exp(-1.8 * dt)
  for (const b of fx.bits) {
    b.x += b.vx * dt
    b.y += b.vy * dt
    if (b.stuff === 'drop') b.vy += 190 * dt
    else b.vx *= slow
    if (b.stuff === 'spark') b.vy *= slow
    b.life -= dt
    // Drops go back where they came from, and bubbles stop where the water does.
    if ((b.stuff === 'drop' && b.vy > 0 && b.y > 0) || (b.stuff === 'bubble' && b.y < 1)) b.life = 0
  }
  for (const l of fx.labels) {
    l.y -= 13 * dt
    l.life -= dt
  }
  fx.bits = fx.bits.filter(b => b.life > 0)
  fx.labels = fx.labels.filter(l => l.life > 0)
}

export function drawFx(ctx: CanvasRenderingContext2D, fx: Fx, width: number, font: string) {
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  for (const b of fx.bits) {
    ctx.globalAlpha = Math.min(1, (b.life / b.max) * 1.4)
    ctx.strokeStyle = b.color
    ctx.lineWidth = b.stuff === 'bubble' ? 0.5 : 1
    ctx.beginPath()
    if (b.stuff === 'bubble') ctx.arc(b.x, b.y, 0.8 + b.max * 0.7, 0, Math.PI * 2)
    else {
      ctx.moveTo(b.x, b.y)
      ctx.lineTo(b.x - b.vx * 0.04, b.y - b.vy * 0.04)
    }
    ctx.stroke()
  }
  ctx.globalCompositeOperation = 'source-over'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `13px ${font}`
  for (const l of fx.labels) {
    ctx.globalAlpha = Math.min(1, l.life * 2)
    ctx.fillStyle = l.color
    ctx.fillText(l.text, Math.max(24, Math.min(width - 24, l.x)), l.y)
  }
  ctx.globalAlpha = 1
}
