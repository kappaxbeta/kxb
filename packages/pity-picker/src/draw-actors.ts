import { DX, DY, W, type Dir } from './grid'
import { KINDS, type Glitch } from './glitches'
import { facets } from './draw-maze'
import { NEON } from './palette'
import { screenX, screenY, type View } from './view'

/**
 * The picker and the glitches.
 *
 * The picker is a holographic prism - the same crystal as a power prism, big,
 * tip first in the direction it is going, spinning on its long axis - with a
 * comet of afterimages behind it. The glitches are flat neon polygons with
 * pixel eyes that look where they are going, and they *glitch*: every so
 * often a body tears into offset bands and splits into red and blue. Scared,
 * they turn to television static; picked, they are only a dashed outline and
 * a pair of eyes hurrying home.
 *
 * Anything within a tile of the board's side edge is drawn twice, once each
 * side, so going through the tunnel slides out of one end and into the other
 * instead of vanishing and popping back.
 */

const HEADING = [-Math.PI / 2, Math.PI, Math.PI / 2, 0]

function wrapped(x: number, draw: (x: number) => void) {
  draw(x)
  if (x < 0.5) draw(x + W)
  if (x > W - 1.5) draw(x - W)
}

export interface Trail {
  x: number
  y: number
}

export function drawPicker(
  ctx: CanvasRenderingContext2D,
  v: View,
  at: { x: number; y: number },
  dir: Dir,
  t: number,
  trail: readonly Trail[],
  bite: number,
): void {
  const { s } = v
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  trail.forEach((point, i) => {
    const k = (i + 1) / (trail.length + 1)
    wrapped(point.x, (x) => {
      ctx.fillStyle = `hsla(${t * 120 + i * 24}, 100%, 60%, ${0.07 + k * 0.16})`
      ctx.beginPath()
      ctx.arc(screenX(v, x), screenY(v, point.y), s * 0.42 * k, 0, Math.PI * 2)
      ctx.fill()
    })
  })
  ctx.restore()

  const long = s * 0.62 * (1 + bite * 0.18)
  const wide = long * (0.3 + 0.42 * Math.abs(Math.cos(t * 5)))
  const hue = t * 90
  wrapped(at.x, (x) => {
    const cx = screenX(v, x)
    const cy = screenY(v, at.y)
    ctx.save()
    ctx.shadowColor = `hsl(${hue}, 100%, 65%)`
    ctx.shadowBlur = s * 0.7
    facets(ctx, cx, cy, long, wide, hue, HEADING[dir])
    ctx.restore()
    // The chromatic split: a cyan and a magenta ghost of the outline either side.
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = 0.55
    for (const [dx, colour] of [[-1.6, NEON.cyan], [1.6, NEON.pink]] as const) {
      ctx.strokeStyle = colour
      ctx.lineWidth = 1.2
      ctx.beginPath()
      const c = Math.cos(HEADING[dir])
      const n = Math.sin(HEADING[dir])
      const pts: [number, number][] = [
        [long, 0],
        [0, wide],
        [-long * 0.8, 0],
        [0, -wide],
      ]
      pts.forEach(([a, b], i) => {
        const px = cx + dx + a * c - b * n
        const py = cy + a * n + b * c
        if (i) ctx.lineTo(px, py)
        else ctx.moveTo(px, py)
      })
      ctx.closePath()
      ctx.stroke()
    }
    ctx.restore()
  })
}

/**
 * A regular polygon, point up - except the square, which sits flat: point up
 * it is a diamond, and the diamond is the picker's shape.
 */
function polygon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, sides: number, turn: number) {
  ctx.beginPath()
  const flat = sides === 4 ? Math.PI / 4 : 0
  for (let i = 0; i < sides; i += 1) {
    const a = turn + flat + (i / sides) * Math.PI * 2 - Math.PI / 2
    const px = cx + Math.cos(a) * r
    const py = cy + Math.sin(a) * r
    if (i) ctx.lineTo(px, py)
    else ctx.moveTo(px, py)
  }
  ctx.closePath()
}

export function drawGlitch(
  ctx: CanvasRenderingContext2D,
  v: View,
  g: Glitch,
  at: { x: number; y: number },
  t: number,
  scaredLeft: number,
  frozen: boolean,
): void {
  const { s } = v
  const kind = KINDS[g.kind]
  const r = s * 0.6
  const bob = g.mode === 'home' ? Math.sin(t * 5 + g.kind) * s * 0.12 : 0
  const turn = Math.sin(t * 1.3 + g.kind) * 0.25
  // A tear every so often, and constantly while the world is frozen on a catch.
  const tearing = frozen || (t * 1.7 + g.kind * 0.37) % 1 < 0.09

  wrapped(at.x, (x) => {
    const cx = screenX(v, x)
    const cy = screenY(v, at.y) + bob
    ctx.save()

    if (g.mode === 'reboot') {
      ctx.setLineDash([3, 3])
      ctx.strokeStyle = kind.colour
      ctx.globalAlpha = 0.7
      ctx.lineWidth = 1.5
      polygon(ctx, cx, cy, r * 0.9, kind.sides, turn)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.globalAlpha = 1
      eyes(ctx, cx, cy, r, g.dir, false)
      ctx.restore()
      return
    }

    if (g.mode === 'scared') {
      const blink = scaredLeft < 2 && Math.floor(t * 7) % 2 === 0
      const colour = blink ? '#ffffff' : '#7df9ff'
      polygon(ctx, cx, cy, r, kind.sides, turn)
      ctx.fillStyle = 'rgba(20, 30, 60, 0.85)'
      ctx.shadowColor = colour
      ctx.shadowBlur = s * 0.6
      ctx.fill()
      ctx.shadowBlur = 0
      ctx.save()
      ctx.clip()
      for (let i = 0; i < 18; i += 1) {
        ctx.fillStyle = `rgba(${blink ? '255,255,255' : '125,249,255'}, ${Math.random() * 0.8})`
        const q = Math.max(1.5, s * 0.1)
        ctx.fillRect(cx - r + Math.random() * r * 2, cy - r + Math.random() * r * 2, q, q)
      }
      ctx.restore()
      ctx.strokeStyle = colour
      ctx.lineWidth = 1.5
      ctx.stroke()
      eyes(ctx, cx, cy, r, g.dir, true)
      ctx.restore()
      return
    }

    const body = () => {
      polygon(ctx, cx, cy, r, kind.sides, turn)
      ctx.fillStyle = kind.colour
      ctx.shadowColor = kind.colour
      ctx.shadowBlur = s * 0.7
      ctx.fill()
      ctx.shadowBlur = 0
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'
      ctx.lineWidth = 1.3
      ctx.stroke()
    }

    if (tearing) {
      // Three bands, each shoved sideways: a frame that did not arrive whole.
      const band = (r * 2) / 3
      for (let i = 0; i < 3; i += 1) {
        ctx.save()
        ctx.beginPath()
        ctx.rect(cx - r * 2, cy - r + i * band, r * 4, band)
        ctx.clip()
        ctx.translate((Math.random() - 0.5) * r * 0.7, 0)
        body()
        ctx.restore()
      }
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = 0.6
      for (const [dx, colour] of [[-3, '#ff2a2a'], [3, '#2a6bff']] as const) {
        polygon(ctx, cx + dx, cy, r, kind.sides, turn)
        ctx.strokeStyle = colour
        ctx.lineWidth = 2
        ctx.stroke()
      }
      ctx.restore()
    } else {
      body()
    }
    eyes(ctx, cx, cy, r, g.dir, false)
    ctx.restore()
  })
}

/** Two pixel eyes, pupils toward where it is going. Scared: two dashes. */
function eyes(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, dir: Dir, scared: boolean) {
  const size = r * 0.34
  const lookX = DX[dir] * r * 0.12
  const lookY = DY[dir] * r * 0.12
  for (const side of [-1, 1]) {
    const ex = cx + side * r * 0.3 + lookX - size / 2
    const ey = cy - r * 0.12 + lookY - size / 2
    if (scared) {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(ex, ey + size * 0.35, size, size * 0.3)
      continue
    }
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(ex, ey, size, size)
    ctx.fillStyle = '#12062e'
    const p = size * 0.5
    ctx.fillRect(ex + size / 2 - p / 2 + DX[dir] * size * 0.25, ey + size / 2 - p / 2 + DY[dir] * size * 0.25, p, p)
  }
}
