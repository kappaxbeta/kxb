import type { Field } from './field'
import type { Game } from './game'
import { neon } from './neon'
import { INK } from './palette'
import { saucerRadius, type Saucer } from './saucer'
import type { Ship } from './ship'
import type { Shot } from './shots'
import { eachCopy } from './view'

/** Everything that is not a rock: the ship, its wake, the saucer, the shots. */

const HULL: [number, number][] = [
  [8.5, 0],
  [-6, 5.4],
  [-3.4, 0],
  [-6, -5.4],
]
export const HULL_EDGES = HULL.map((p, i) => [p, HULL[(i + 1) % HULL.length]] as const)

const lazy = (make: () => Path2D) => {
  let path: Path2D | null = null
  // Not at import: this module is loaded on the server too, where there is no Path2D.
  return () => (path ??= make())
}
const hull = lazy(() => {
  const p = new Path2D()
  HULL.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)))
  p.closePath()
  return p
})
const saucerShape = lazy(() => {
  // For a radius of ten; the small one is the same drawing, scaled.
  const p = new Path2D('M-10 0 L-4 -3.6 L4 -3.6 L10 0 L4 4 L-4 4 Z M-10 0 L10 0')
  p.addPath(new Path2D('M-4 -3.6 Q-3 -8 0 -8 Q3 -8 4 -3.6'))
  return p
})

export interface Wake {
  points: { x: number; y: number; hot: number }[]
}
export const makeWake = (): Wake => ({ points: [] })
const WAKE = 34

export function trail(wake: Wake, ship: Ship | null) {
  if (ship) wake.points.push({ x: ship.x, y: ship.y, hot: ship.thrust })
  if (!ship || wake.points.length > WAKE) wake.points.shift()
}

/** Where it has been, pink fading to aqua, brighter where the engine was on. */
export function drawWake(ctx: CanvasRenderingContext2D, wake: Wake, field: Field) {
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  for (let i = 1; i < wake.points.length; i++) {
    const a = wake.points[i - 1]
    const b = wake.points[i]
    // Round an edge, or warped: there is no line between those two places.
    if (Math.abs(a.x - b.x) > field.w / 3 || Math.abs(a.y - b.y) > field.h / 3) continue
    const k = i / wake.points.length
    ctx.strokeStyle = k > 0.5 ? INK.pink : INK.aqua
    ctx.globalAlpha = k * k * (0.1 + 0.5 * b.hot)
    ctx.lineWidth = 0.6 + k * 2.6
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}

export function drawShip(ctx: CanvasRenderingContext2D, ship: Ship, field: Field, clock: number) {
  // Blinking means nothing can touch it.
  const faint = ship.safe > 0 && Math.sin(clock * 22) > 0.2
  eachCopy(field, ship.x, ship.y, 14, (x, y) => {
    ctx.save()
    ctx.translate(x, y)
    if (ship.bubble) {
      const path = new Path2D()
      path.arc(0, 0, 13 + Math.sin(clock * 4) * 0.5, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(5, 255, 161, 0.09)'
      ctx.fill(path)
      neon(ctx, path, INK.mint, 0.6, 0.75)
    }
    ctx.rotate(ship.angle)
    if (ship.thrust > 0.05) {
      const flame = new Path2D()
      const reach = (7 + Math.random() * 6) * (0.4 + 0.6 * ship.thrust)
      flame.moveTo(-4.4, 2.4)
      flame.lineTo(-4.4 - reach, 0)
      flame.lineTo(-4.4, -2.4)
      neon(ctx, flame, INK.peach, 0.8)
    }
    ctx.globalAlpha = faint ? 0.3 : 1
    ctx.fillStyle = 'rgba(26, 11, 59, 0.85)'
    ctx.fill(hull())
    neon(ctx, hull(), INK.ice, 0.85)
    ctx.restore()
  })
}

export function drawSaucer(ctx: CanvasRenderingContext2D, ufo: Saucer, field: Field, clock: number) {
  const scale = saucerRadius(ufo.small) / 10
  for (const y of [ufo.y, ufo.y - field.h, ufo.y + field.h]) {
    if (y < -12 || y > field.h + 12) continue
    ctx.save()
    ctx.translate(ufo.x, y)
    ctx.rotate(Math.sin(clock * 3) * 0.12)
    ctx.scale(scale, scale)
    ctx.fillStyle = 'rgba(8, 40, 48, 0.8)'
    ctx.fill(saucerShape())
    neon(ctx, saucerShape(), INK.mint, 0.8 / scale)
    ctx.fillStyle = Math.sin(clock * 14) > 0 ? INK.hot : INK.sun
    for (const x of [-5, 0, 5]) ctx.fillRect(x - 0.7, 1.2, 1.4, 1.4)
    ctx.restore()
  }
}

export function drawShots(ctx: CanvasRenderingContext2D, shots: Shot[], field: Field) {
  const yours = new Path2D()
  const theirs = new Path2D()
  for (const s of shots) {
    const v = Math.hypot(s.vx, s.vy) || 1
    const tail = s.theirs ? 3 : 7
    eachCopy(field, s.x, s.y, tail, (x, y) => {
      const path = s.theirs ? theirs : yours
      path.moveTo(x - (s.vx / v) * tail, y - (s.vy / v) * tail)
      path.lineTo(x, y)
    })
  }
  neon(ctx, yours, INK.sun, 1.1)
  neon(ctx, theirs, INK.mint, 1.6)
}

/** The ship, when there is one to see. */
export const shipOf = (g: Game): Ship | null => (g.phase === 'playing' || g.phase === 'clearing' ? g.ship : null)
