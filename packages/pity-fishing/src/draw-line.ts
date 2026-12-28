import { rodTip } from './draw-pier'
import { drawFish } from './draw-fish'
import { pityOf, type Game, type Leap } from './game'
import { t } from './german'
import { neon } from './neon'
import { INK, strain } from './palette'
import { Pen } from './pen'
import { BUCKET, castTo, TIP } from './sea'
import { SPECIES } from './species'

/**
 * The line and what is on the end of it - where the game is actually played,
 * so everything you need to know is here and not in a corner: the line turns
 * from mint to yellow to pink as it tightens, a ring round the fish says the
 * same thing in numbers' stead, and a "!" says it is about to run.
 */
export function drawLine(ctx: CanvasRenderingContext2D, g: Game, clock: number, font: string) {
  const tip = rodTip(g)
  if (g.phase === 'winding') drawAim(ctx, g, clock)
  if (g.phase === 'mending' || g.phase === 'dusk' || g.phase === 'over') return

  const idle = g.phase === 'ready' || g.phase === 'winding'
  const end = idle ? { x: tip.x + Math.sin(clock * 1.6) * 1.5, y: tip.y + 11 } : g.hook
  const tension = g.fight?.tension ?? (g.phase === 'sinking' ? 0.7 : 0.5)
  const line = new Path2D()
  line.moveTo(tip.x, tip.y)
  // A loose line sags, a tight one is a ruler - and near the end, a string on a guitar.
  const sag = (1 - tension) * Math.min(26, Math.hypot(end.x - tip.x, end.y - tip.y) * 0.25)
  const hum = tension > 0.8 ? Math.sin(clock * 90) * (tension - 0.8) * 7 : 0
  line.quadraticCurveTo((tip.x + end.x) / 2 - sag + hum, (tip.y + end.y) / 2 + sag * 0.4, end.x, end.y)
  neon(ctx, line, g.fight ? strain(tension) : INK.ice, g.fight ? 0.4 + tension * 0.35 : 0.3, g.fight ? 1 : 0.8)

  if (g.fight) drawCatch(ctx, g, clock, font)
  else drawHook(ctx, end.x, end.y, g.hook.lively, g.phase === 'sinking', clock)
}

/** Where a cast would come down if you let go now. */
function drawAim(ctx: CanvasRenderingContext2D, g: Game, clock: number) {
  const to = castTo(g.sea, g.power)
  ctx.fillStyle = INK.sun
  for (let i = 1; i < 12; i++) {
    const t = i / 12
    const y = TIP.y * (1 - t) - Math.sin(t * Math.PI) * (16 + 26 * g.power)
    ctx.globalAlpha = 0.25 + 0.6 * t
    ctx.beginPath()
    ctx.arc(TIP.x + (to - TIP.x) * t, y, 0.9, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  const ring = new Path2D()
  ring.ellipse(to, 0, 7 + Math.sin(clock * 9), 2.4, 0, 0, Math.PI * 2)
  neon(ctx, ring, INK.sun, 0.7)
}

function drawHook(ctx: CanvasRenderingContext2D, x: number, y: number, lively: number, lit: boolean, clock: number) {
  if (lively > 0) {
    const ring = new Path2D()
    ring.arc(x, y, 5 + (0.9 - lively) * 14, 0, Math.PI * 2)
    neon(ctx, ring, INK.sun, 0.4, lively * 0.7)
  }
  // It shines in the water. On the pier it would only shine in the angler's face.
  if (lit) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 22)
    glow.addColorStop(0, 'rgba(255, 251, 150, 0.35)')
    glow.addColorStop(1, 'rgba(255, 251, 150, 0)')
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = glow
    ctx.fillRect(x - 22, y - 22, 44, 44)
    ctx.globalCompositeOperation = 'source-over'
  }
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(Math.sin(clock * 4) * 0.2)
  ctx.fillStyle = INK.hot
  ctx.fill(new Pen(1).m(0, -3.4).l(2, 0).l(0, 3).l(-2, 0).z().path)
  neon(ctx, new Pen(1).m(0, 2.6).l(0, 5).q(0, 8, 2.6, 7.4).q(4, 6.8, 3.4, 4.8).path, INK.ice, 0.5)
  ctx.restore()
}

/** The gauge: three quarters of a circle, open at the bottom. */
const FROM = Math.PI * 0.75
const SPAN = Math.PI * 1.5
/** Past this the ring is drawn as danger. */
const RED = 0.82

function drawCatch(ctx: CanvasRenderingContext2D, g: Game, clock: number, font: string) {
  const fight = g.fight!
  const { fish, tension, mood } = fight
  const { x, y } = g.hook
  const running = mood === 'run'
  const nose = SPECIES[fish.kind].size * fish.scale * 0.8
  const thrash = running ? Math.sin(clock * 38) * 0.22 : Math.sin(clock * 6) * 0.08
  // Nose to the line: up towards the rod, or hauling away from it.
  const angle = (running ? 0.75 : -0.95) + thrash
  const dir = running ? 1 : -1
  drawFish(ctx, fish.kind, {
    x: x - Math.cos(angle) * nose * dir, y: y - Math.sin(angle) * nose,
    dir, angle, scale: fish.scale, phase: fish.phase, pity: pityOf(g), hooked: true,
  })

  const cx = x - Math.cos(angle) * nose * dir * 0.6
  const cy = y - Math.sin(angle) * nose * 0.6
  const r = Math.max(17, SPECIES[fish.kind].size * fish.scale * 1.35 + 6)
  ctx.lineCap = 'butt'
  ctx.lineWidth = 3
  ctx.globalAlpha = 0.5
  ctx.strokeStyle = INK.night
  ctx.beginPath()
  ctx.arc(cx, cy, r, FROM, FROM + SPAN)
  ctx.stroke()
  ctx.strokeStyle = INK.hot
  ctx.beginPath()
  ctx.arc(cx, cy, r, FROM + SPAN * RED, FROM + SPAN)
  ctx.stroke()
  ctx.globalAlpha = 1
  const fill = new Path2D()
  fill.arc(cx, cy, r, FROM, FROM + SPAN * Math.max(0.01, tension))
  neon(ctx, fill, strain(tension), 1.3)

  if (mood === 'calm') return
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `${running ? 13 : 20}px ${font}`
  ctx.fillStyle = running ? INK.hot : INK.sun
  ctx.globalAlpha = running ? 1 : 0.6 + 0.4 * Math.sin(clock * 30)
  ctx.fillText(running ? t('RUN') : '!', cx, cy - r - 8)
  ctx.globalAlpha = 1
}

/** A fish on its way from the water to the bucket, whoever's idea it was. */
export function drawLeap(ctx: CanvasRenderingContext2D, l: Leap, pity: number, clock: number) {
  const x = l.x + (BUCKET.x - l.x) * l.t
  const y = (BUCKET.y - 2) * l.t - Math.sin(l.t * Math.PI) * 62
  drawFish(ctx, l.kind, {
    x, y, dir: -1, angle: l.gift ? 1.1 - l.t * 2.2 : -clock * 9, scale: l.scale * (1 - 0.45 * l.t),
    phase: clock * 20, pity: l.gift ? 3 : pity, hooked: !l.gift,
  })
}
