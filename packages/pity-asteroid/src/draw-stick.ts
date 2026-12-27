import { STICK_RING, type Stick } from './input'
import { INK } from './palette'

/** The thumb stick, in CSS pixels: a ring where the thumb landed, a dot where it is. Past the ring, it burns. */
export function drawStick(ctx: CanvasRenderingContext2D, stick: Stick) {
  const lean = Math.hypot(stick.dx, stick.dy)
  const burning = lean > STICK_RING
  const k = burning ? (STICK_RING + 8) / lean : 1
  ctx.lineWidth = 2
  ctx.globalAlpha = 0.55
  ctx.strokeStyle = burning ? INK.peach : INK.aqua
  ctx.beginPath()
  ctx.arc(stick.x, stick.y, STICK_RING, 0, Math.PI * 2)
  ctx.stroke()
  ctx.globalAlpha = 0.8
  ctx.fillStyle = burning ? INK.peach : INK.pink
  ctx.beginPath()
  ctx.arc(stick.x + stick.dx * k, stick.y + stick.dy * k, 13, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
}
