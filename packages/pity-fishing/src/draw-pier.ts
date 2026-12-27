import { inView, type View } from './camera'
import type { Game } from './game'
import { neon } from './neon'
import { INK } from './palette'
import { lit, Pen } from './pen'
import { BUCKET, DECK, PIER, TIP } from './sea'

/**
 * The pier, and whoever is sitting on it: two palms, a sign that says fishing,
 * a bucket that fills up, and an angler in a bucket hat who has all evening.
 */

const HANDS = { x: PIER + 2, y: DECK - 10 }

/**
 * The rod's end as it is drawn: back over the shoulder while a cast is wound,
 * and pulled down towards the water by whatever is on the line.
 */
export function rodTip(g: Game): { x: number; y: number } {
  if (g.phase === 'winding') return { x: TIP.x - 30 * g.power, y: TIP.y - 16 * Math.sin(g.power * Math.PI * 0.6) }
  const bend = g.fight ? g.fight.tension : 0
  return { x: TIP.x + 1.5 * bend, y: TIP.y + 17 * bend * bend }
}

export function drawPier(ctx: CanvasRenderingContext2D, v: View, g: Game, clock: number) {
  if (!inView(v, -130, 110)) return
  drawPalm(ctx, 5, DECK, 8, -88, clock)
  drawPalm(ctx, 14, DECK, 27, -62, clock + 2)
  drawSign(ctx, clock)

  const posts = ctx.createLinearGradient(0, DECK, 0, 105)
  posts.addColorStop(0, '#2a0f5e')
  posts.addColorStop(1, 'rgba(26, 11, 59, 0)')
  const edge = ctx.createLinearGradient(0, DECK, 0, 95)
  edge.addColorStop(0, INK.pink)
  edge.addColorStop(1, 'rgba(255, 113, 206, 0)')
  for (const x of [4, 24, PIER - 6]) {
    ctx.fillStyle = posts
    ctx.fillRect(x, DECK, 4.5, 116)
    ctx.fillStyle = edge
    ctx.fillRect(x + 4, DECK, 0.7, 106)
  }
  ctx.fillStyle = '#1f0b4a'
  ctx.fillRect(-20, DECK, PIER + 20, 4.5)
  ctx.strokeStyle = 'rgba(255, 113, 206, 0.35)'
  ctx.lineWidth = 0.5
  ctx.beginPath()
  for (let x = 4; x < PIER; x += 7) {
    ctx.moveTo(x, DECK)
    ctx.lineTo(x, DECK + 4.5)
  }
  ctx.stroke()
  const deck = new Path2D()
  deck.moveTo(-20, DECK)
  deck.lineTo(PIER, DECK)
  deck.lineTo(PIER, DECK + 4.5)
  neon(ctx, deck, INK.pink, 0.8)

  drawBucket(ctx, g)
  drawAngler(ctx, g, clock)
}

function drawPalm(ctx: CanvasRenderingContext2D, x: number, y: number, tx: number, ty: number, clock: number) {
  const sway = Math.sin(clock * 0.7) * 1.5
  const top = { x: tx + sway, y: ty }
  const trunk = new Path2D()
  trunk.moveTo(x, y)
  trunk.quadraticCurveTo(x - 3, (y + ty) / 2, top.x, top.y)
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#1b0a45'
  ctx.lineWidth = 3.4
  ctx.stroke(trunk)
  ctx.save()
  ctx.translate(1.6, 0)
  neon(ctx, trunk, INK.lilac, 0.35, 0.8)
  ctx.restore()
  for (const [a, long] of [[-2.9, 22], [-2.35, 23], [-1.75, 17], [-1.2, 20], [-0.6, 25], [-0.1, 23], [0.45, 15], [2.75, 15]]) {
    const swing = a + Math.sin(clock * 0.9 + a * 2) * 0.05
    const mx = top.x + Math.cos(swing) * long * 0.55
    const my = top.y + Math.sin(swing) * long * 0.55 - 4
    const ex = top.x + Math.cos(swing) * long
    const ey = top.y + Math.sin(swing) * long + long * 0.36
    const leaf = new Path2D()
    leaf.moveTo(top.x, top.y)
    leaf.quadraticCurveTo(mx, my - 2, ex, ey)
    leaf.quadraticCurveTo(mx, my + 5, top.x, top.y)
    ctx.fillStyle = '#220c55'
    ctx.fill(leaf)
    const rib = new Path2D()
    rib.moveTo(top.x, top.y)
    rib.quadraticCurveTo(mx, my - 2, ex, ey)
    neon(ctx, rib, INK.mint, 0.35, 0.8)
  }
}

/** 釣り: fishing. One of the tubes is on its way out. */
function drawSign(ctx: CanvasRenderingContext2D, clock: number) {
  const x = 15
  const y = DECK - 41
  ctx.fillStyle = '#1b0a45'
  ctx.fillRect(x + 5.6, y, 1.6, 41)
  const board = new Path2D()
  board.rect(x, y, 13, 26)
  ctx.fillStyle = '#12062e'
  ctx.fill(board)
  neon(ctx, board, INK.aqua, 0.4)
  const dying = Math.sin(clock * 31) > 0.2 && Math.sin(clock * 1.7) > 0.93
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 9.5px 'Hiragino Kaku Gothic ProN', 'Yu Gothic', 'Noto Sans JP', sans-serif`
  ctx.globalCompositeOperation = 'lighter'
  ;['釣', 'り'].forEach((glyph, i) => {
    ctx.globalAlpha = i === 1 && dying ? 0.2 : 1
    ctx.fillStyle = INK.hot
    ctx.fillText(glyph, x + 6.5, y + 7.5 + i * 11.4)
    ctx.globalAlpha *= 0.5
    ctx.fillStyle = INK.ice
    ctx.fillText(glyph, x + 6.5, y + 7.5 + i * 11.4)
  })
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}

function drawBucket(ctx: CanvasRenderingContext2D, g: Game) {
  const { x } = BUCKET
  const caught = Object.values(g.bucket).reduce((sum, n) => sum + n, 0)
  // Tails over the rim, up to as many as fit.
  for (let i = 0; i < Math.min(3, caught); i++) {
    const tail = new Pen(3.4)
    tail.m(0, 0).l(-0.6, -1.5).l(0, -1.1).l(0.6, -1.5).z()
    ctx.save()
    ctx.translate(x - 2.6 + i * 2.6, DECK - 8)
    ctx.rotate((i - 1) * 0.3)
    lit(ctx, tail, [INK.aqua, INK.peach, INK.lilac][i], 0.35)
    ctx.restore()
  }
  lit(ctx, new Pen(1).m(x - 5, DECK - 9).l(x + 5, DECK - 9).l(x + 3.8, DECK).l(x - 3.8, DECK).z(), INK.mint, 0.5, 0.25)
}

function drawAngler(ctx: CanvasRenderingContext2D, g: Game, clock: number) {
  const pull = g.fight ? g.fight.tension : 0
  // Leans back on a heavy line, and breathes otherwise.
  const lean = -3.5 * pull + Math.sin(clock * 1.4) * 0.3
  const hip = { x: PIER - 3, y: DECK - 1.5 }
  const neck = { x: hip.x + 1.5 + lean, y: hip.y - 12 }
  const swing = Math.sin(clock * 1.8) * 1.4

  const legs = new Path2D()
  legs.moveTo(hip.x, hip.y)
  legs.lineTo(PIER + 3, hip.y)
  legs.lineTo(PIER + 3.5 + swing, hip.y + 9)
  legs.moveTo(hip.x, hip.y)
  legs.lineTo(PIER + 1, hip.y + 0.4)
  legs.lineTo(PIER + 0.5 - swing, hip.y + 9)
  neon(ctx, legs, INK.lilac, 0.8)

  lit(ctx, new Pen(1).m(neck.x - 2.6, neck.y).l(neck.x + 2.4, neck.y).l(hip.x + 3, hip.y + 1).l(hip.x - 3, hip.y + 1).z(), INK.aqua, 0.6, 0.3)
  lit(ctx, new Pen(1).o(neck.x + 0.6, neck.y - 4, 3.6), INK.peach, 0.5, 0.35)
  lit(ctx, new Pen(1).m(neck.x - 4.6, neck.y - 4.8).l(neck.x + 6, neck.y - 4.8).l(neck.x + 3.8, neck.y - 6.4).l(neck.x + 3, neck.y - 9.4).l(neck.x - 2, neck.y - 9.4).l(neck.x - 2.6, neck.y - 6.4).z(), INK.hot, 0.5, 0.5)

  const hands = { x: HANDS.x + lean * 0.6, y: HANDS.y }
  const arm = new Path2D()
  arm.moveTo(neck.x + 1, neck.y + 2.5)
  arm.lineTo(hands.x - 3, hands.y + 3)
  arm.lineTo(hands.x, hands.y)
  neon(ctx, arm, INK.aqua, 0.7)

  const tip = rodTip(g)
  const rod = new Path2D()
  rod.moveTo(hands.x - 4, hands.y + 3)
  rod.lineTo(hands.x, hands.y)
  // Stiff near the hands: the control point stays where a straight rod would be.
  rod.quadraticCurveTo(hands.x + (tip.x - hands.x) * 0.55, hands.y + (TIP.y - hands.y) * (g.phase === 'winding' ? 0.8 : 0.72), tip.x, tip.y)
  neon(ctx, rod, INK.sun, 0.55)
}
