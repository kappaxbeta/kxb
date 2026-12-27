import { BOMB_LEN, SHIELD_H, SHIELD_W, SHIP_H, SHIP_W, SHIP_Y, SHOT_LEN, PRISM_Y } from './field'
import { alienBox } from './formation'
import type { Game } from './game'
import { holoHue, INK } from './palette'
import type { Shield } from './shields'
import { PAD, hueIndex, type Bank, type Baked } from './sprite-bank'
import { PRISM, widthOf } from './sprites'

/**
 * Everything that moves, in field units: the formation, the prism, the
 * shields, the cannon, and the shots between them.
 *
 * Sprites come pre-baked from ./sprite-bank, so drawing an alien is choosing
 * its hue and stamping it. The shields are the one thing drawn cell by cell,
 * because they are the one thing that changes shape.
 */

function stamp(ctx: CanvasRenderingContext2D, b: Baked, x: number, y: number) {
  ctx.drawImage(b.canvas, x - PAD, y - PAD, b.w, b.h)
}

function drawShield(ctx: CanvasRenderingContext2D, s: Shield, clock: number, tilt: number) {
  // Glass: a rainbow laid across it that slides, and a cyan rim glow.
  const g = ctx.createLinearGradient(s.x, s.y, s.x + SHIELD_W, s.y + SHIELD_H)
  const h = holoHue(s.x, s.y, clock, tilt)
  g.addColorStop(0, `hsla(${h}, 100%, 75%, 0.9)`)
  g.addColorStop(0.5, `hsla(${h + 70}, 100%, 70%, 0.75)`)
  g.addColorStop(1, `hsla(${h + 150}, 100%, 65%, 0.9)`)
  ctx.fillStyle = g
  ctx.beginPath()
  for (let r = 0; r < SHIELD_H; r++) {
    // One rectangle per run of lit cells, not per cell.
    let start = -1
    for (let c = 0; c <= SHIELD_W; c++) {
      const on = c < SHIELD_W && s.cells[r * SHIELD_W + c] === 1
      if (on && start < 0) start = c
      if (!on && start >= 0) {
        ctx.rect(s.x + start, s.y + r, c - start, 1.02)
        start = -1
      }
    }
  }
  // A dark halo rather than a bright one: the shields sit in front of the
  // sun's hottest stripes, and glass glowing on a glowing sun is a blur.
  ctx.shadowColor = 'rgba(12, 3, 34, 0.95)'
  ctx.shadowBlur = 3
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'
  ctx.lineWidth = 0.4
  ctx.stroke()
}

export function drawPieces(ctx: CanvasRenderingContext2D, g: Game, bank: Bank, clock: number, tilt: number) {
  const f = g.formation

  for (const s of g.shields) drawShield(ctx, s, clock, tilt)

  for (const a of f.aliens) {
    if (!a.alive) continue
    const b = alienBox(f, a)
    const baked = bank.alien[a.kind][f.pose][hueIndex(holoHue(b.x, b.y, clock, tilt))]
    stamp(ctx, baked, b.x, b.y)
  }

  if (g.prism) {
    const w = widthOf(PRISM)
    // Its lights chase round the wheel faster than anything else on the board.
    stamp(ctx, bank.prism[hueIndex((clock * 240) % 360)], g.prism.x - w / 2, PRISM_Y)
  }

  // Bombs: a short zigzag that wriggles as it falls.
  ctx.lineWidth = 1
  ctx.lineCap = 'round'
  ctx.shadowColor = INK.pink
  ctx.shadowBlur = 5
  ctx.strokeStyle = '#ffd2f4'
  ctx.beginPath()
  for (const b of g.bombs) {
    const phase = Math.floor(b.y / 3 + b.style) % 2 === 0 ? 1 : -1
    ctx.moveTo(b.x, b.y)
    ctx.lineTo(b.x + phase, b.y + BOMB_LEN * 0.33)
    ctx.lineTo(b.x - phase, b.y + BOMB_LEN * 0.66)
    ctx.lineTo(b.x, b.y + BOMB_LEN)
  }
  ctx.stroke()

  // Your shots: thin white bolts with a cyan glow.
  ctx.shadowColor = INK.cyan
  ctx.shadowBlur = 6
  ctx.fillStyle = '#ffffff'
  for (const s of g.shots) ctx.fillRect(s.x - 0.5, s.y, 1, SHOT_LEN)
  ctx.shadowBlur = 0

  if (g.phase === 'playing' || g.phase === 'clearing') {
    const x = g.ship.x - SHIP_W / 2
    stamp(ctx, bank.ship, x, SHIP_Y)
    // A thruster flicker under it, and the bubble round it when pity has bought one.
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = `rgba(255, 63, 210, ${0.4 + 0.3 * Math.sin(clock * 40)})`
    ctx.fillRect(g.ship.x - 2, SHIP_Y + SHIP_H, 4, 1.5 + Math.random())
    ctx.globalCompositeOperation = 'source-over'
    if (g.ship.bubble) {
      const r = SHIP_W * 0.85
      const ring = ctx.createLinearGradient(g.ship.x - r, SHIP_Y, g.ship.x + r, SHIP_Y + SHIP_H)
      const h = (clock * 120) % 360
      ring.addColorStop(0, `hsla(${h}, 100%, 70%, 0.9)`)
      ring.addColorStop(0.5, `hsla(${h + 120}, 100%, 70%, 0.9)`)
      ring.addColorStop(1, `hsla(${h + 240}, 100%, 70%, 0.9)`)
      ctx.strokeStyle = ring
      ctx.lineWidth = 0.8
      ctx.shadowColor = INK.ice
      ctx.shadowBlur = 6
      ctx.beginPath()
      ctx.ellipse(g.ship.x, SHIP_Y + SHIP_H / 2, r, r * 0.75, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.shadowBlur = 0
    }
  }
}
