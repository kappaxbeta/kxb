import { drawFloor } from './floor'
import { LOOKS, type Look } from './looks'

/**
 * The room the table stands in: a dusk, a slatted sun, and a floor going off
 * to meet it.
 *
 * Everything that holds still - sky, sun, clouds - is painted once per size
 * and act onto a second canvas and copied from there. Only the floor and the
 * stars are drawn every frame, at thirty a second: it is a background, and a
 * phone has better things to do.
 */
export interface Sky {
  act(index: number, sun: boolean): void
  dispose(): void
}

/** Where the floor meets the sky, as a share of the height. */
export const HORIZON = 0.56

function ramp(ctx: CanvasRenderingContext2D, from: number, to: number, colors: readonly string[]) {
  const paint = ctx.createLinearGradient(0, from, 0, to)
  colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color))
  return paint
}

/** Long and soft and a little flat: the clouds off a lift door, not weather. */
function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  for (const [dx, dy, s] of [
    [-1.7, 0.16, 0.8],
    [-0.8, -0.12, 0.95],
    [0.2, -0.24, 1.1],
    [1.1, 0, 0.9],
    [2, 0.18, 0.7],
  ]) {
    ctx.save()
    ctx.translate(x + dx * r, y + dy * r)
    ctx.scale(1.5, 0.52)
    const puff = ctx.createRadialGradient(0, 0, 0, 0, 0, r * s)
    puff.addColorStop(0, color)
    puff.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = puff
    ctx.fillRect(-r * s, -r * s, r * s * 2, r * s * 2)
    ctx.restore()
  }
}

function paintStill(ctx: CanvasRenderingContext2D, w: number, h: number, look: Look, sun: boolean) {
  const floor = h * HORIZON
  ctx.fillStyle = ramp(ctx, 0, floor, look.sky)
  ctx.fillRect(0, 0, w, h)

  const r = Math.min(w * 0.36, h * 0.3)
  const x = w / 2
  const y = floor - r * 0.62
  const halo = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 2.3)
  halo.addColorStop(0, look.glow)
  halo.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, w, floor)

  if (sun) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.clip()
    // Only what is between the slats, which get wider towards the floor.
    ctx.beginPath()
    let from = y - r
    for (let i = 0; i < 7; i++) {
      const slat = y + r * (0.08 + i * 0.15)
      ctx.rect(x - r, from, r * 2, slat - from)
      from = slat + r * (0.018 + i * 0.013)
    }
    ctx.clip()
    ctx.fillStyle = ramp(ctx, y - r, y + r, look.disc)
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
    ctx.restore()
  }

  cloud(ctx, w * 0.14, floor * 0.72, Math.max(60, w * 0.09), look.cloud)
  cloud(ctx, w * 0.88, floor * 0.5, Math.max(50, w * 0.075), look.cloud)
  cloud(ctx, w * 0.72, floor * 0.95, Math.max(70, w * 0.1), look.cloud)
  cloud(ctx, w * 0.3, floor * 0.99, Math.max(60, w * 0.08), look.cloud)
}

export function startSky(canvas: HTMLCanvasElement): Sky {
  const ctx = canvas.getContext('2d')
  if (!ctx) return { act() {}, dispose() {} }
  const still = document.createElement('canvas')
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
  const stars = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random() ** 1.5 * 0.8, r: 0.6 + Math.random() * 1.2, at: Math.random() * 7 }))
  let look = LOOKS[0]
  let sun = true
  let w = 0
  let h = 0
  let frame = 0
  let last = 0

  const paint = (now: number) => {
    if (w === 0 || h === 0) return
    const t = calm.matches ? 0 : now / 1000
    ctx.drawImage(still, 0, 0, w, h)
    ctx.fillStyle = '#fff'
    for (const star of stars) {
      ctx.globalAlpha = 0.35 + 0.4 * Math.sin(t * 1.3 + star.at)
      ctx.fillRect(star.x * w, star.y * h * HORIZON * 0.7, star.r, star.r)
    }
    ctx.globalAlpha = 1
    drawFloor(ctx, w, h, h * HORIZON, look, t)
  }

  const repaint = () => {
    const still2d = still.getContext('2d')
    if (!still2d || w === 0) return
    const ratio = canvas.width / w
    still.width = canvas.width
    still.height = canvas.height
    still2d.setTransform(ratio, 0, 0, ratio, 0, 0)
    paintStill(still2d, w, h, look, sun)
    paint(last)
  }

  const watch = new ResizeObserver(() => {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
    w = canvas.clientWidth
    h = canvas.clientHeight
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    repaint()
  })
  watch.observe(canvas)

  const loop = (now: number) => {
    frame = requestAnimationFrame(loop)
    if (now - last < 32 || calm.matches) return
    last = now
    paint(now)
  }
  frame = requestAnimationFrame(loop)

  return {
    act(index, withSun) {
      if (look === LOOKS[index] && sun === withSun) return
      look = LOOKS[index]
      sun = withSun
      repaint()
    },
    dispose() {
      cancelAnimationFrame(frame)
      watch.disconnect()
    },
  }
}
