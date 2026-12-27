import type { Look } from './looks'

/**
 * The floor, three ways: polished tiles in the mall, water at the plaza, and
 * a lit grid for the sunset. Each act's first glance is what it stands on.
 */
export function drawFloor(ctx: CanvasRenderingContext2D, w: number, h: number, top: number, look: Look, t: number) {
  const deep = h - top
  const base = ctx.createLinearGradient(0, top, 0, h)
  base.addColorStop(0, look.sky[2])
  base.addColorStop(0.28, look.floorDark)
  base.addColorStop(1, '#0d0524')
  ctx.fillStyle = base
  ctx.fillRect(0, top, w, deep)

  if (look.floor === 'tiles') tiles(ctx, w, top, deep, look, t)
  else if (look.floor === 'water') water(ctx, w, top, deep, look, t)
  else grid(ctx, w, top, deep, look, t)

  // The horizon itself, lit.
  ctx.fillStyle = look.sky[3]
  ctx.globalAlpha = 0.85
  ctx.fillRect(0, top - 1, w, 2)
  ctx.globalAlpha = 1
}

/** How far down the screen something `z` away is: 1 at your feet, 0 at the horizon. */
const down = (z: number) => 1 / z

function tiles(ctx: CanvasRenderingContext2D, w: number, top: number, deep: number, look: Look, t: number) {
  const roll = (t * 0.22) % 2
  const wide = w * 0.2
  ctx.fillStyle = look.floorLight
  for (let row = 0; row < 18; row++) {
    const near = 1 + Math.max(0, row - roll) * 0.42
    const far = 1 + Math.max(0, row + 1 - roll) * 0.42
    if (row + 1 - roll <= 0) continue
    const y1 = top + deep * down(near)
    const y2 = top + deep * down(far)
    ctx.globalAlpha = Math.max(0.03, 0.34 - row * 0.016)
    ctx.beginPath()
    const reach = Math.ceil((w / 2 / wide) * far) + 1
    for (let col = -reach; col < reach; col++) {
      if ((col + row) & 1) continue
      ctx.moveTo(w / 2 + (col * wide) / near, y1)
      ctx.lineTo(w / 2 + ((col + 1) * wide) / near, y1)
      ctx.lineTo(w / 2 + ((col + 1) * wide) / far, y2)
      ctx.lineTo(w / 2 + (col * wide) / far, y2)
    }
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

function water(ctx: CanvasRenderingContext2D, w: number, top: number, deep: number, look: Look, t: number) {
  // The sun's road across it, broken into strokes that slide.
  for (let i = 0; i < 26; i++) {
    const p = (i + 0.5) / 26
    const y = top + deep * p ** 1.7
    const sway = Math.sin(t * 0.8 + i * 1.9)
    const half = w * (0.1 + p * 0.16) * (0.6 + 0.4 * Math.sin(t * 0.6 + i * 2.7))
    ctx.fillStyle = i % 3 ? look.floorLight : '#ffffff'
    ctx.globalAlpha = 0.42 * (1 - p * 0.75)
    ctx.fillRect(w / 2 - half + sway * w * 0.03, y, half * 2, 1 + p * 3)
    ctx.globalAlpha = 0.16 * (1 - p * 0.6)
    ctx.fillRect(w * (0.5 + 0.42 * Math.sin(i * 5.1)) + sway * 14, y + 3, w * 0.09, 1 + p * 2)
  }
  ctx.globalAlpha = 1
}

function grid(ctx: CanvasRenderingContext2D, w: number, top: number, deep: number, look: Look, t: number) {
  ctx.strokeStyle = look.floorLight
  ctx.lineWidth = 1.4
  const roll = (t * 0.3) % 1
  for (let row = 0; row < 20; row++) {
    const y = top + deep * down(1 + Math.max(0, row + 1 - roll) * 0.36)
    ctx.globalAlpha = Math.max(0.05, 0.6 - row * 0.03)
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }
  ctx.globalAlpha = 0.4
  ctx.beginPath()
  for (let col = -24; col <= 24; col++) {
    ctx.moveTo(w / 2 + col * w * 0.012, top)
    ctx.lineTo(w / 2 + col * w * 0.16, top + deep)
  }
  ctx.stroke()
  ctx.globalAlpha = 1
}
