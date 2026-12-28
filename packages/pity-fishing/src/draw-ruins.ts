import { further, inView, type View } from './camera'
import { t } from './german'
import { neon } from './neon'
import { INK } from './palette'
import { DEPTH } from './sea'

/**
 * What has sunk: columns, a few windows nobody closed, and the floor, which is
 * the grid every one of these places turns out to be built on.
 *
 * All of it stands further away than the fish and is drawn dimmer, so nothing
 * here can be mistaken for something to catch.
 */
interface Drifting {
  /** Across, 0 to 1. */
  x: number
  y: number
  tilt: number
}

const COLUMNS: (Drifting & { tall: number })[] = [
  { x: 0.86, y: 200, tilt: 0.5, tall: 54 },
  { x: 0.2, y: 315, tilt: -0.35, tall: 70 },
  { x: 0.72, y: 440, tilt: 0.22, tall: 62 },
]

export const WINDOWS: (Drifting & { title: string; lines: string[] })[] = [
  { x: 0.24, y: 170, tilt: -0.1, title: 'SEA.EXE', lines: ['not responding', '(it is calm)'] },
  { x: 0.8, y: 320, tilt: 0.12, title: 'MALL', lines: ['closed in 1996', 'please swim on'] },
  { x: 0.3, y: 460, tilt: 0.07, title: 'WARNING', lines: ['you are deep', '[ ok ]'] },
]

const FLOOR = DEPTH - 28

export function drawRuins(ctx: CanvasRenderingContext2D, v: View, clock: number, font: string) {
  const { w } = v.sea
  for (const c of COLUMNS) {
    const y = further(v, c.y, 0.3)
    if (!inView(v, y - 60, y + 60)) continue
    ctx.save()
    ctx.translate(c.x * w, y + Math.sin(clock * 0.5 + c.x * 9) * 3)
    ctx.rotate(c.tilt + Math.sin(clock * 0.3 + c.y) * 0.04)
    column(ctx, c.tall, 0.42)
    ctx.restore()
  }
  for (const box of WINDOWS) {
    const y = further(v, box.y, 0.2)
    if (!inView(v, y - 30, y + 30)) continue
    ctx.save()
    ctx.translate(box.x * w, y + Math.sin(clock * 0.6 + box.y) * 4)
    ctx.rotate(box.tilt + Math.sin(clock * 0.4 + box.x * 7) * 0.05)
    popup(ctx, box.title, box.lines, font)
    ctx.restore()
  }
  if (inView(v, FLOOR - 90, DEPTH + 60)) drawFloor(ctx, v, clock)
}

/** A column around the origin, broken off at the top. */
function column(ctx: CanvasRenderingContext2D, tall: number, alpha: number) {
  const half = tall / 2
  const r = 6.5
  const shaft = new Path2D()
  shaft.moveTo(-r, half)
  shaft.lineTo(-r * 0.86, -half + 4)
  shaft.lineTo(-r * 0.2, -half - 3)
  shaft.lineTo(r * 0.3, -half + 3)
  shaft.lineTo(r * 0.86, -half)
  shaft.lineTo(r, half)
  shaft.closePath()
  ctx.globalAlpha = alpha
  ctx.fillStyle = '#26105c'
  ctx.fill(shaft)
  const flutes = new Path2D()
  for (const x of [-0.5, -0.1, 0.3, 0.65]) {
    flutes.moveTo(r * x, half)
    flutes.lineTo(r * x * 0.88, -half + 6)
  }
  ctx.strokeStyle = INK.lilac
  ctx.lineWidth = 0.5
  ctx.stroke(flutes)
  const foot = new Path2D()
  foot.rect(-r - 2.5, half, r * 2 + 5, 4)
  neon(ctx, shaft, INK.lilac, 0.6)
  neon(ctx, foot, INK.lilac, 0.6)
  ctx.globalAlpha = 1
}

function popup(ctx: CanvasRenderingContext2D, title: string, lines: string[], font: string) {
  const w = 66
  const h = 34
  ctx.globalAlpha = 0.42
  ctx.fillStyle = '#2a1466'
  ctx.fillRect(-w / 2, -h / 2, w, h)
  const bar = ctx.createLinearGradient(-w / 2, 0, w / 2, 0)
  bar.addColorStop(0, INK.hot)
  bar.addColorStop(1, INK.aqua)
  ctx.fillStyle = bar
  ctx.fillRect(-w / 2 + 1, -h / 2 + 1, w - 2, 8)
  ctx.strokeStyle = INK.ice
  ctx.lineWidth = 0.6
  ctx.strokeRect(-w / 2, -h / 2, w, h)
  ctx.strokeRect(w / 2 - 7.5, -h / 2 + 2.5, 5, 5)
  ctx.fillStyle = INK.ice
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.font = `7px ${font}`
  ctx.fillText(t.any(title), -w / 2 + 3, -h / 2 + 5.4)
  ctx.textAlign = 'center'
  lines.forEach((line, i) => ctx.fillText(t.any(line), 0, -h / 2 + 16.5 + i * 9))
  ctx.globalAlpha = 1
}

function drawFloor(ctx: CanvasRenderingContext2D, v: View, clock: number) {
  const { w } = v.sea
  const end = DEPTH + 60
  // Standing ones, along the horizon.
  for (const [x, tall] of [[0.08, 74], [0.2, 48], [0.78, 60], [0.93, 84]]) {
    ctx.save()
    ctx.translate(x * w, FLOOR - tall / 2 + 1)
    column(ctx, tall, 0.55)
    ctx.restore()
  }
  const paint = ctx.createLinearGradient(0, FLOOR, 0, end)
  paint.addColorStop(0, '#3a1280')
  paint.addColorStop(1, '#12062e')
  ctx.fillStyle = paint
  ctx.fillRect(-20, FLOOR, w + 40, end - FLOOR)

  const lines = new Path2D()
  for (let i = -14; i <= 14; i++) {
    lines.moveTo(w / 2 + i * w * 0.05, FLOOR)
    lines.lineTo(w / 2 + i * w * 0.19, end)
  }
  const roll = (clock * 0.12) % 1
  for (let i = 0; i < 9; i++) {
    const y = FLOOR + (end - FLOOR) * ((i + roll) / 9) ** 2.1
    lines.moveTo(-20, y)
    lines.lineTo(w + 20, y)
  }
  ctx.globalCompositeOperation = 'lighter'
  ctx.strokeStyle = INK.hot
  ctx.globalAlpha = 0.4
  ctx.lineWidth = 0.6
  ctx.stroke(lines)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
  const horizon = new Path2D()
  horizon.moveTo(-20, FLOOR)
  horizon.lineTo(w + 20, FLOOR)
  neon(ctx, horizon, INK.pink, 0.8)
}
