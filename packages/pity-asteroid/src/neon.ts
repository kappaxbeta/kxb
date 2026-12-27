/**
 * One neon tube: the same line three times, wide and faint to thin and pale.
 *
 * `shadowBlur` would be one call instead of three, and is what makes a canvas
 * crawl on a phone: it blurs every stroke, every frame. Three plain strokes,
 * added together, read as the same glow and cost next to nothing. Widths are
 * in whatever space the caller is drawing in.
 */
export function neon(ctx: CanvasRenderingContext2D, path: Path2D, color: string, width: number, alpha = 1) {
  const before = ctx.globalAlpha
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.strokeStyle = color
  for (const [wide, faint] of [
    [7, 0.1],
    [3.4, 0.22],
    [1.4, 0.95],
  ]) {
    ctx.globalAlpha = before * alpha * faint
    ctx.lineWidth = width * wide
    ctx.stroke(path)
  }
  // The gas itself, paler down the middle.
  ctx.strokeStyle = '#ffffff'
  ctx.globalAlpha = before * alpha * 0.32
  ctx.lineWidth = width * 0.5
  ctx.stroke(path)
  ctx.globalAlpha = before
  ctx.globalCompositeOperation = 'source-over'
}
