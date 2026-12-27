import { neon } from './neon'

/**
 * A path drawn on a fish-sized sheet: nose at 1, tail near -1, up is negative.
 * The shapes in ./draw-fish are all written on it, so a kind can be made
 * bigger in ./species without touching its outline.
 */
export class Pen {
  readonly path = new Path2D()
  constructor(private readonly k: number) {}
  m(x: number, y: number) {
    this.path.moveTo(x * this.k, y * this.k)
    return this
  }
  l(x: number, y: number) {
    this.path.lineTo(x * this.k, y * this.k)
    return this
  }
  q(cx: number, cy: number, x: number, y: number) {
    this.path.quadraticCurveTo(cx * this.k, cy * this.k, x * this.k, y * this.k)
    return this
  }
  b(ax: number, ay: number, bx: number, by: number, x: number, y: number) {
    this.path.bezierCurveTo(ax * this.k, ay * this.k, bx * this.k, by * this.k, x * this.k, y * this.k)
    return this
  }
  o(x: number, y: number, rx: number, ry = rx) {
    this.path.moveTo((x + rx) * this.k, y * this.k)
    this.path.ellipse(x * this.k, y * this.k, rx * this.k, ry * this.k, 0, 0, Math.PI * 2)
    return this
  }
  z() {
    this.path.closePath()
    return this
  }
}

/** A lit thing: dark inside with a breath of its colour, neon round the edge. */
export function lit(ctx: CanvasRenderingContext2D, pen: Pen, ink: string, width = 0.7, tint = 0.34) {
  const before = ctx.globalAlpha
  ctx.fillStyle = '#150733'
  ctx.globalAlpha = before * 0.88
  ctx.fill(pen.path)
  ctx.fillStyle = ink
  ctx.globalAlpha = before * tint
  ctx.fill(pen.path)
  ctx.globalAlpha = before
  neon(ctx, pen.path, ink, width)
}
