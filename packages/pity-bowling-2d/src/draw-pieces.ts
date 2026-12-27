import type { Ball, Pin } from './bodies'
import { liftOf, rakeY, SWEEP, type Game } from './game'
import { DECK, GUTTER_OUT, PIN_FALLEN_R, PIN_HALF, PIN_R, PIT } from './lane'

/**
 * Ball, pins, the rake and the aim, drawn in lane widths over ./draw-lane.
 *
 * Seen from straight above, so a standing pin is a white disc with its head in
 * the middle and a fallen one is the familiar bottle in profile. The ball is
 * the one holographic object on the lane: a rainbow sphere with a great circle
 * and three finger holes that turn with it, so you can see it roll and see it
 * hook.
 */

const hsl = (h: number, s: number, l: number, a = 1) => `hsla(${((h % 360) + 360) % 360}, ${s}%, ${l}%, ${a})`

/** Shadows fall down and right on screen: +x, -y on the lane. */
const SHADOW: [number, number] = [0.014, -0.02]

function rotate(q: Ball['q'], x: number, y: number, z: number): [number, number, number] {
  const [w, qx, qy, qz] = q
  // v' = v + 2w (q x v) + 2 q x (q x v)
  const tx = 2 * (qy * z - qz * y)
  const ty = 2 * (qz * x - qx * z)
  const tz = 2 * (qx * y - qy * x)
  return [
    x + w * tx + (qy * tz - qz * ty),
    y + w * ty + (qz * tx - qx * tz),
    z + w * tz + (qx * ty - qy * tx),
  ]
}

const HOLES: [number, number, number][] = [
  [-0.2, 0.22, 0.95],
  [0.2, 0.22, 0.95],
  [0, -0.3, 0.95],
].map(([x, y, z]) => {
  const l = Math.hypot(x, y, z)
  return [x / l, y / l, z / l] as [number, number, number]
})

function ball(ctx: CanvasRenderingContext2D, b: Ball, t: number) {
  if (b.gone) return
  const r = b.r * (b.gutter ? 0.9 : 1)

  ctx.fillStyle = 'rgba(0,0,0,0.35)'
  ctx.beginPath()
  ctx.ellipse(b.x + SHADOW[0] * 1.4, b.y + SHADOW[1] * 1.4, r * 1.02, r * 0.95, 0, 0, Math.PI * 2)
  ctx.fill()

  const h = t * 50
  const g = ctx.createRadialGradient(b.x - r * 0.35, b.y + r * 0.35, r * 0.05, b.x, b.y, r)
  g.addColorStop(0, hsl(h, 100, 82))
  g.addColorStop(0.45, hsl(h + 110, 90, 55))
  g.addColorStop(1, hsl(h + 230, 85, 28))
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(b.x, b.y, r, 0, Math.PI * 2)
  ctx.fill()

  ctx.save()
  ctx.beginPath()
  ctx.arc(b.x, b.y, r, 0, Math.PI * 2)
  ctx.clip()

  // A rainbow great circle, so the roll is visible.
  ctx.lineWidth = r * 0.16
  ctx.lineCap = 'round'
  const steps = 40
  let prev: [number, number, number] | null = null
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2
    const p = rotate(b.q, Math.cos(a), 0, Math.sin(a))
    if (prev && p[2] > 0 && prev[2] > 0) {
      ctx.strokeStyle = hsl(h + i * 9, 100, 75, 0.35 + 0.5 * p[2])
      ctx.beginPath()
      ctx.moveTo(b.x + prev[0] * r, b.y + prev[1] * r)
      ctx.lineTo(b.x + p[0] * r, b.y + p[1] * r)
      ctx.stroke()
    }
    prev = p
  }

  for (const [hx, hy, hz] of HOLES) {
    const [x, y, z] = rotate(b.q, hx, hy, hz)
    if (z <= 0.05) continue
    ctx.fillStyle = `rgba(8,0,20,${0.4 + z * 0.5})`
    ctx.beginPath()
    ctx.ellipse(b.x + x * r, b.y + y * r, r * 0.17 * Math.sqrt(z), r * 0.17, Math.atan2(y, x), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  // The highlight never moves: it belongs to the room's light, not the ball.
  const spec = ctx.createRadialGradient(b.x - r * 0.4, b.y + r * 0.42, 0, b.x - r * 0.4, b.y + r * 0.42, r * 0.5)
  spec.addColorStop(0, 'rgba(255,255,255,0.85)')
  spec.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = spec
  ctx.beginPath()
  ctx.arc(b.x, b.y, r, 0, Math.PI * 2)
  ctx.fill()

  if (b.gutter) {
    ctx.fillStyle = 'rgba(10,0,30,0.35)'
    ctx.fill()
  }
}

function standing(ctx: CanvasRenderingContext2D, p: Pin, t: number, lift: number) {
  const scale = 1 + lift * 0.3
  const alpha = 1 - lift * 0.75
  const sway = p.wobble * 0.018 * Math.sin(t * 26)
  const hx = p.x + Math.cos(p.wobbleA) * sway
  const hy = p.y + Math.sin(p.wobbleA) * sway
  const r = PIN_R * scale

  ctx.globalAlpha = alpha
  ctx.fillStyle = 'rgba(0,0,0,0.3)'
  ctx.beginPath()
  ctx.arc(p.x + SHADOW[0] * (1 + lift * 3), p.y + SHADOW[1] * (1 + lift * 3), r, 0, Math.PI * 2)
  ctx.fill()

  const body = ctx.createRadialGradient(hx - r * 0.3, hy + r * 0.3, r * 0.1, p.x, p.y, r)
  body.addColorStop(0, '#ffffff')
  body.addColorStop(0.7, '#e9e4f2')
  body.addColorStop(1, '#a99fc0')
  ctx.fillStyle = body
  ctx.beginPath()
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = '#e0183c'
  ctx.lineWidth = r * 0.13
  ctx.beginPath()
  ctx.arc(hx, hy, r * 0.68, 0, Math.PI * 2)
  ctx.stroke()

  const head = ctx.createRadialGradient(hx - r * 0.15, hy + r * 0.15, 0, hx, hy, r * 0.5)
  head.addColorStop(0, '#ffffff')
  head.addColorStop(1, '#d9d2e8')
  ctx.fillStyle = head
  ctx.beginPath()
  ctx.arc(hx, hy, r * 0.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
}

/** A pin's profile, base to head: [distance along it 0..1, half-width]. */
const PROFILE: [number, number][] = [
  [0, 0.6], [0.12, 0.85], [0.3, 1], [0.45, 0.88], [0.58, 0.46], [0.68, 0.4],
  [0.8, 0.58], [0.9, 0.52], [0.97, 0.3], [1, 0],
]

function widthAt(k: number) {
  for (let i = 1; i < PROFILE.length; i++) {
    const [k1, w1] = PROFILE[i]
    const [k0, w0] = PROFILE[i - 1]
    if (k <= k1) {
      const u = (k - k0) / (k1 - k0)
      return w0 + (w1 - w0) * (0.5 - 0.5 * Math.cos(u * Math.PI))
    }
  }
  return 0
}

function fallen(ctx: CanvasRenderingContext2D, p: Pin) {
  const len = (PIN_HALF + PIN_FALLEN_R) * 2
  const fat = PIN_FALLEN_R * 1.12
  ctx.save()
  ctx.translate(p.x + SHADOW[0] * 0.6, p.y + SHADOW[1] * 0.6)
  ctx.rotate(p.a)
  const outline = () => {
    ctx.beginPath()
    const n = 24
    for (let i = 0; i <= n; i++) {
      const k = i / n
      ctx[i ? 'lineTo' : 'moveTo'](-len / 2 + k * len, widthAt(k) * fat)
    }
    for (let i = n; i >= 0; i--) {
      const k = i / n
      ctx.lineTo(-len / 2 + k * len, -widthAt(k) * fat)
    }
    ctx.closePath()
  }
  outline()
  ctx.fillStyle = 'rgba(0,0,0,0.3)'
  ctx.fill()
  ctx.restore()

  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate(p.a)
  outline()
  const g = ctx.createLinearGradient(0, -fat, 0, fat)
  g.addColorStop(0, '#9a8fb5')
  g.addColorStop(0.35, '#ffffff')
  g.addColorStop(1, '#bdb3d3')
  ctx.fillStyle = g
  ctx.fill()
  ctx.clip()
  ctx.fillStyle = '#e0183c'
  for (const k of [0.6, 0.67]) ctx.fillRect(-len / 2 + k * len, -fat, len * 0.025, fat * 2)
  ctx.restore()
}

function rake(ctx: CanvasRenderingContext2D, g: Game, t: number) {
  if (g.phase !== 'sweep') return
  const at = g.t
  const y = rakeY(at) ?? (at < 0.35 ? DECK - 0.1 : PIT)
  const alpha = at < 0.35 ? at / 0.35 : at > SWEEP.clear ? Math.max(0, 1 - (at - SWEEP.clear) / 0.3) : 1
  if (alpha <= 0) return
  ctx.save()
  ctx.globalAlpha = alpha
  const grad = ctx.createLinearGradient(-GUTTER_OUT, 0, GUTTER_OUT, 0)
  for (let i = 0; i <= 6; i++) grad.addColorStop(i / 6, hsl(t * 90 + i * 60, 100, 70, 0.55))
  ctx.fillStyle = grad
  ctx.fillRect(-GUTTER_OUT, y - 0.025, GUTTER_OUT * 2, 0.05)
  ctx.fillStyle = 'rgba(255,255,255,0.7)'
  ctx.fillRect(-GUTTER_OUT, y - 0.006, GUTTER_OUT * 2, 0.012)
  ctx.restore()
}

/**
 * The aim: a dotted line as far as the arrows, a curl over the ball for the
 * spin, and a ring that fills while a key is held for power. Only the first
 * stretch of the line is shown - where the ball goes after the oil is the
 * part you are meant to learn.
 */
function aimGuide(ctx: CanvasRenderingContext2D, g: Game, t: number) {
  if (g.phase !== 'aim') return
  const b = g.world.ball
  const { angle, spin, power, charging } = g.aim
  const dx = Math.sin(angle)
  const dy = Math.cos(angle)
  for (let i = 1; i <= 14; i++) {
    const d = b.r + 0.05 + i * 0.11
    ctx.fillStyle = hsl(t * 90 + i * 25, 100, 80, 0.85 * (1 - i / 16))
    ctx.beginPath()
    ctx.arc(b.x + dx * d, b.y + dy * d, 0.011, 0, Math.PI * 2)
    ctx.fill()
  }
  if (Math.abs(spin) > 0.05) {
    ctx.strokeStyle = hsl(t * 90, 100, 80, 0.9)
    ctx.lineWidth = 0.012
    const r = b.r * 1.55
    const sweep = spin * 1.6
    ctx.beginPath()
    ctx.arc(b.x, b.y, r, Math.PI / 2, Math.PI / 2 - sweep, spin > 0)
    ctx.stroke()
    const end = Math.PI / 2 - sweep
    const ex = b.x + Math.cos(end) * r
    const ey = b.y + Math.sin(end) * r
    ctx.beginPath()
    ctx.arc(ex, ey, 0.018, 0, Math.PI * 2)
    ctx.fillStyle = ctx.strokeStyle
    ctx.fill()
  }
  if (charging) {
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'
    ctx.lineWidth = 0.02
    ctx.beginPath()
    ctx.arc(b.x, b.y, b.r * 1.9, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = hsl(120 - power * 120, 100, 60)
    ctx.beginPath()
    ctx.arc(b.x, b.y, b.r * 1.9, Math.PI / 2, Math.PI / 2 - power * Math.PI * 2, true)
    ctx.stroke()
  }
}

export function drawPieces(ctx: CanvasRenderingContext2D, g: Game, t: number) {
  const lift = liftOf(g)
  const w = g.world
  for (const p of w.pins) if (!p.standing && !p.gone) fallen(ctx, p)
  // Over the pins lying on the deck, under the ones standing: a pin is taller than a ball.
  ball(ctx, w.ball, t)
  for (const p of w.pins) if (p.standing && !p.gone) standing(ctx, p, t, lift)
  rake(ctx, g, t)
  aimGuide(ctx, g, t)
}
