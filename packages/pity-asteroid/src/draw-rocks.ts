import { bearing, type Field } from './field'
import { neon } from './neon'
import { INK, ROCK_INK } from './palette'
import { RADIUS, type Rock } from './rocks'
import { eachCopy } from './view'

/**
 * The rocks: cut glass, badly registered, and - once they pity you - faces.
 *
 * Each is its outline in neon over a dark, slightly see-through body, a few
 * facet lines to the middle, and two ghosts of the outline slipped sideways
 * in aqua and pink, which is what a tape does to a hard edge. The face is
 * drawn upright however the rock is tumbling, because a face that spins is
 * scary and these are supposed to be nice about it.
 */

interface Cut {
  outline: Path2D
  facets: Path2D
}

/** A rock never changes shape, so its paths are cut once and dropped with it. */
const cuts = new WeakMap<Rock, Cut>()

export function corners(rock: Rock): { x: number; y: number }[] {
  const r = RADIUS[rock.size]
  return rock.shape.map((reach, i) => {
    const a = (i / rock.shape.length) * Math.PI * 2
    return { x: Math.cos(a) * reach * r, y: Math.sin(a) * reach * r }
  })
}

function cutOf(rock: Rock): Cut {
  const known = cuts.get(rock)
  if (known) return known
  const points = corners(rock)
  const outline = new Path2D()
  points.forEach((p, i) => (i ? outline.lineTo(p.x, p.y) : outline.moveTo(p.x, p.y)))
  outline.closePath()
  const facets = new Path2D()
  // Off centre, or it looks like a pizza.
  const hub = { x: points[0].x * 0.22, y: points[2].y * 0.22 }
  points.forEach((p, i) => {
    if (i % 2) return
    facets.moveTo(p.x, p.y)
    facets.lineTo(hub.x, hub.y)
  })
  const cut = { outline, facets }
  cuts.set(rock, cut)
  return cut
}

export function drawRocks(
  ctx: CanvasRenderingContext2D,
  rocks: Rock[],
  field: Field,
  ship: { x: number; y: number } | null,
  pity: number,
  clock: number,
) {
  for (const rock of rocks) {
    const { outline, facets } = cutOf(rock)
    const ink = ROCK_INK[rock.size]
    const born = Math.min(1, rock.age / 0.35)
    eachCopy(field, rock.x, rock.y, RADIUS[rock.size] * 1.3, (x, y) => {
      ctx.save()
      ctx.translate(x, y)
      ctx.globalAlpha = 0.3 + 0.7 * born

      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.lineWidth = 0.6
      for (const [ghost, off] of [
        [INK.aqua, -1.3],
        [INK.hot, 1.3],
      ] as const) {
        ctx.save()
        ctx.translate(off, 0)
        ctx.rotate(rock.angle)
        ctx.globalAlpha *= 0.45
        ctx.strokeStyle = ghost
        ctx.stroke(outline)
        ctx.restore()
      }
      ctx.restore()

      ctx.save()
      ctx.rotate(rock.angle)
      ctx.fillStyle = 'rgba(20, 7, 52, 0.78)'
      ctx.fill(outline)
      ctx.strokeStyle = ink
      ctx.lineWidth = 0.5
      ctx.globalAlpha *= 0.32
      if (pity === 0) ctx.stroke(facets)
      ctx.restore()

      ctx.save()
      ctx.rotate(rock.angle)
      neon(ctx, outline, ink, 0.85)
      ctx.restore()

      if (pity > 0) drawFace(ctx, rock, ship ? bearing(field, rock, ship) : Math.PI / 2, pity, clock)
      ctx.restore()
    })
  }
}

/** Two eyes on you, and a mouth that gets sorrier: a small o, a frown, then tears. */
function drawFace(ctx: CanvasRenderingContext2D, rock: Rock, look: number, pity: number, clock: number) {
  const r = RADIUS[rock.size]
  const eye = r * 0.13
  const apart = r * 0.27
  const lift = -r * 0.1
  const dx = Math.cos(look) * r * 0.07
  const dy = Math.sin(look) * r * 0.07
  // Everybody blinks on their own clock.
  const blink = (clock + rock.id * 1.7) % 3.6 < 0.12
  ctx.fillStyle = INK.ice
  ctx.strokeStyle = INK.ice
  ctx.lineWidth = Math.max(0.5, r * 0.05)
  ctx.lineCap = 'round'
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.ellipse(side * apart + dx, lift + dy, eye, blink ? eye * 0.12 : eye * 1.25, 0, 0, Math.PI * 2)
    ctx.fill()
    if (pity >= 2) {
      // Worried brows: up in the middle.
      ctx.beginPath()
      ctx.moveTo(side * (apart + eye * 1.5) + dx, lift - eye * 1.7 + dy)
      ctx.lineTo(side * (apart - eye) + dx, lift - eye * 2.7 + dy)
      ctx.stroke()
    }
  }
  ctx.beginPath()
  if (pity === 1) ctx.ellipse(dx, r * 0.26 + dy, eye * 0.6, eye * 0.75, 0, 0, Math.PI * 2)
  else ctx.arc(dx, r * 0.42 + dy, r * 0.17, Math.PI * 1.15, Math.PI * 1.85)
  ctx.stroke()
  if (pity >= 3 && rock.size > 1) {
    const fall = (clock * 0.8 + rock.id * 0.37) % 1
    ctx.save()
    ctx.fillStyle = INK.aqua
    ctx.globalAlpha *= 1 - fall
    ctx.beginPath()
    ctx.ellipse(apart + dx, lift + eye * 2 + fall * r * 0.5, eye * 0.45, eye * 0.75, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}
