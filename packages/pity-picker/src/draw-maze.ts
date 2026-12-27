import { DOOR, H, NEST, W, WALL, kindAt } from './grid'
import { PRISM, SHARD, type Maze } from './maze'
import { NEON, VOID, foilHue, hsl } from './palette'
import type { View } from './view'

/**
 * The maze as a hologram: neon tubes on a pane of dark glass.
 *
 * ---------------------------------------------------------------------------
 * Tubes, not blocks
 * ---------------------------------------------------------------------------
 * Every wall tile is a node, joined to each wall tile beside it by a fat line
 * with round ends. Stroked three times - a wide glowing rainbow, the same
 * without the glow, then a dark core - that is a hollow neon tube with two
 * bright edges, which is what a maze in an arcade looks like and what a grid
 * of filled squares never does.
 *
 * `shadowBlur` is the expensive part, so the tubes are drawn once per maze
 * and size into an offscreen canvas (`paintMaze`) and copied every frame, with
 * a hue rotation sliding through them so the foil still moves.
 *
 * The pickups are drawn live, because they disappear.
 */

export interface MazeArt {
  canvas: HTMLCanvasElement | OffscreenCanvas
  /** The margin, in CSS pixels, the glow needs round the board. */
  pad: number
}

export function paintMaze(maze: Maze, v: View): MazeArt {
  const { s, dpr } = v
  const pad = Math.ceil(s * 1.2)
  const width = W * s + pad * 2
  const height = H * s + pad * 2
  const canvas =
    typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(Math.ceil(width * dpr), Math.ceil(height * dpr))
      : Object.assign(document.createElement('canvas'), { width: Math.ceil(width * dpr), height: Math.ceil(height * dpr) })
  const g = canvas.getContext('2d') as CanvasRenderingContext2D | null
  if (!g) return { canvas, pad }
  g.scale(dpr, dpr)
  g.translate(pad, pad)

  // The glass, and a faint tile grid etched in it.
  g.fillStyle = VOID.panel
  roundRect(g, -s * 0.35, -s * 0.35, W * s + s * 0.7, H * s + s * 0.7, s * 0.6)
  g.fill()
  g.strokeStyle = 'rgba(160, 120, 255, 0.06)'
  g.lineWidth = 1
  g.beginPath()
  for (let x = 1; x < W; x += 1) {
    g.moveTo(x * s, 0)
    g.lineTo(x * s, H * s)
  }
  for (let y = 1; y < H; y += 1) {
    g.moveTo(0, y * s)
    g.lineTo(W * s, y * s)
  }
  g.stroke()

  const tubes = new Path2D()
  const wall = (x: number, y: number) => x >= 0 && x < W && y >= 0 && y < H && kindAt(maze.tiles, x, y) === WALL
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      if (!wall(x, y)) continue
      const cx = (x + 0.5) * s
      const cy = (y + 0.5) * s
      let joined = false
      if (wall(x + 1, y)) {
        tubes.moveTo(cx, cy)
        tubes.lineTo(cx + s, cy)
        joined = true
      }
      if (wall(x, y + 1)) {
        tubes.moveTo(cx, cy)
        tubes.lineTo(cx, cy + s)
        joined = true
      }
      if (!joined && !wall(x - 1, y) && !wall(x, y - 1)) {
        tubes.moveTo(cx, cy)
        tubes.lineTo(cx + 0.01, cy)
      }
    }
  }

  const foil = g.createLinearGradient(0, 0, W * s, H * s)
  ;[300, 250, 190, 160, 320, 30].forEach((hue, i, all) => foil.addColorStop(i / (all.length - 1), hsl(hue, 62)))
  const width0 = s * 0.46
  const edge = Math.max(1.6, s * 0.1)
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.strokeStyle = foil
  g.lineWidth = width0
  g.shadowColor = 'rgba(255, 70, 220, 0.85)'
  g.shadowBlur = s * 0.8
  g.stroke(tubes)
  g.shadowBlur = 0
  g.stroke(tubes)
  g.strokeStyle = VOID.deep
  g.lineWidth = Math.max(1, width0 - edge * 2)
  g.stroke(tubes)
  g.strokeStyle = 'rgba(255, 255, 255, 0.16)'
  g.lineWidth = 1
  g.stroke(tubes)

  // The nest: a faint field inside, and the door as a bright bar.
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const kind = kindAt(maze.tiles, x, y)
      if (kind === NEST) {
        g.fillStyle = 'rgba(176, 107, 255, 0.06)'
        g.fillRect(x * s, y * s, s, s)
      }
      if (kind === DOOR) {
        g.fillStyle = NEON.pink
        g.shadowColor = NEON.pink
        g.shadowBlur = s * 0.5
        g.fillRect(x * s - s * 0.1, (y + 0.42) * s, s * 1.2, Math.max(2, s * 0.16))
        g.shadowBlur = 0
      }
    }
  }
  return { canvas, pad }
}

/**
 * Copy the tubes onto the frame. `shimmer` slides the hue; `flash` (0..1) is
 * the maze-cleared strobe.
 */
export function drawMaze(ctx: CanvasRenderingContext2D, v: View, art: MazeArt, t: number, flash: number): void {
  const x = v.ox - art.pad
  const y = v.oy - art.pad
  const w = W * v.s + art.pad * 2
  const h = H * v.s + art.pad * 2
  ctx.save()
  ctx.filter = `hue-rotate(${Math.sin(t * 0.6) * 28 + flash * 360}deg)${flash ? ` brightness(${1 + flash})` : ''}`
  ctx.drawImage(art.canvas, x, y, w, h)
  ctx.restore()
}

export function drawPickups(ctx: CanvasRenderingContext2D, v: View, pickups: Uint8Array, t: number): void {
  const { s } = v
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const what = pickups[y * W + x]
      if (!what) continue
      const cx = v.ox + (x + 0.5) * s
      const cy = v.oy + (y + 0.5) * s
      const hue = foilHue(x, y, t)
      if (what === SHARD) {
        const r = s * 0.11
        ctx.fillStyle = hsl(hue, 60, 0.22)
        diamond(ctx, cx, cy, r * 2.4, r * 2.4)
        ctx.fill()
        ctx.fillStyle = hsl(hue, 78)
        diamond(ctx, cx, cy, r, r)
        ctx.fill()
      } else if (what === PRISM) {
        const pulse = 1 + 0.14 * Math.sin(t * 6 + x)
        const r = s * 0.36 * pulse
        const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 2.4)
        halo.addColorStop(0, hsl(hue, 70, 0.5))
        halo.addColorStop(1, hsl(hue, 60, 0))
        ctx.fillStyle = halo
        ctx.fillRect(cx - r * 2.4, cy - r * 2.4, r * 4.8, r * 4.8)
        facets(ctx, cx, cy, r, r * (0.45 + 0.4 * Math.abs(Math.cos(t * 2.2 + y))), hue, 0)
      }
    }
  }
  ctx.restore()
}

/**
 * A spinning crystal: four triangles round a centre, the narrow axis
 * squeezed by how far it has turned. The picker is a bigger one of these, and
 * so is a prism - which is the point: you pick up what you are.
 */
export function facets(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  long: number,
  wide: number,
  hue: number,
  angle: number,
): void {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const at = (along: number, across: number): [number, number] => [
    cx + along * cos - across * sin,
    cy + along * sin + across * cos,
  ]
  const points = [at(long, 0), at(0, wide), at(-long * 0.8, 0), at(0, -wide)]
  for (let i = 0; i < 4; i += 1) {
    const [ax, ay] = points[i]
    const [bx, by] = points[(i + 1) % 4]
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(ax, ay)
    ctx.lineTo(bx, by)
    ctx.closePath()
    ctx.fillStyle = hsl(hue + i * 70, 55 + (i % 2) * 18)
    ctx.fill()
  }
  ctx.beginPath()
  points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)))
  ctx.closePath()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'
  ctx.lineWidth = Math.max(1, long * 0.09)
  ctx.stroke()
}

function diamond(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number) {
  ctx.beginPath()
  ctx.moveTo(cx, cy - ry)
  ctx.lineTo(cx + rx, cy)
  ctx.lineTo(cx, cy + ry)
  ctx.lineTo(cx - rx, cy)
  ctx.closePath()
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}
