import { neon } from './neon'
import { INK, KIND_INK } from './palette'
import { lit, Pen } from './pen'
import { SPECIES, type Kind } from './species'

/**
 * What everything looks like. One function per kind, each drawing itself
 * around the origin facing right; `drawFish` does the placing and turning.
 *
 * They only have faces once they have noticed you (`pity`), which is a thing
 * the rest of the shelf does too: feelings are what you get for losing.
 */
export interface Pose {
  x: number
  y: number
  dir?: 1 | -1
  /** Turned nose-up (negative) or nose-down, in radians. */
  angle?: number
  scale?: number
  /** Where it is in its swimming. */
  phase?: number
  pity?: number
  /** On the line, and not happy. */
  hooked?: boolean
}

interface Look {
  /** Half its length, in sea units. */
  k: number
  /** The tail's swing, -1 to 1. */
  wag: number
  phase: number
  pity: number
  hooked: boolean
  ink: string
}

type Draw = (ctx: CanvasRenderingContext2D, look: Look) => void

export function drawFish(ctx: CanvasRenderingContext2D, kind: Kind, pose: Pose) {
  const { x, y, dir = 1, angle = 0, scale = 1, phase = 0, pity = 0, hooked = false } = pose
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(dir, 1)
  ctx.rotate(angle)
  DRAW[kind](ctx, { k: SPECIES[kind].size * scale, wag: Math.sin(phase * 1.6), phase, pity, hooked, ink: KIND_INK[kind] })
  ctx.restore()
}

/** An eye; with feelings, a worried brow and a small mouth to go with it. */
function face(ctx: CanvasRenderingContext2D, look: Look, x: number, y: number, r: number, mouth?: readonly [number, number]) {
  const { k, pity, hooked } = look
  const R = r * k * (hooked ? 1.25 : 1)
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(x * k, y * k, R, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = INK.night
  ctx.beginPath()
  // Sorry eyes look down at you; hooked ones look at nothing.
  ctx.arc(x * k + R * (hooked ? 0 : 0.25), y * k + R * (pity > 0 && !hooked ? 0.3 : 0), R * (hooked ? 0.36 : 0.55), 0, Math.PI * 2)
  ctx.fill()
  if (pity < 1) return
  ctx.strokeStyle = '#ffffff'
  ctx.lineCap = 'round'
  ctx.lineWidth = Math.max(0.45, R * 0.4)
  ctx.beginPath()
  ctx.moveTo(x * k - R * 1.3, y * k - R * 1.25)
  ctx.lineTo(x * k + R * 1.1, y * k - R * 2.1)
  ctx.stroke()
  if (!mouth) return
  ctx.beginPath()
  ctx.arc(mouth[0] * k, mouth[1] * k + R * 0.6, R * 0.75, Math.PI * 1.15, Math.PI * 1.85)
  ctx.stroke()
}

/** Something flat and coloured, inside an outline. */
function inside(ctx: CanvasRenderingContext2D, pen: Pen, paint: () => void) {
  ctx.save()
  ctx.clip(pen.path)
  paint()
  ctx.restore()
}

const forkedTail = (k: number, at: number, wag: number, long: number, high: number) =>
  new Pen(k)
    .m(at, 0)
    .l(at - long, -high + wag * 0.16)
    .l(at - long * 0.6, wag * 0.12)
    .l(at - long, high + wag * 0.16)
    .z()

const DRAW: Record<Kind, Draw> = {
  tetra(ctx, look) {
    const { k, wag, ink } = look
    lit(ctx, forkedTail(k, -0.62, wag, 0.5, 0.42), ink, 0.5)
    lit(ctx, new Pen(k).m(1, 0.02).q(0.5, -0.56, -0.1, -0.44).q(-0.5, -0.3, -0.7, -0.08).l(-0.7, 0.08).q(-0.5, 0.32, -0.1, 0.46).q(0.5, 0.56, 1, 0.02).z(), ink, 0.55)
    // The stripe is the whole fish, really.
    neon(ctx, new Pen(k).m(0.42, 0.12).q(0, 0.02, -0.64, 0.05).path, INK.hot, 0.8)
    face(ctx, look, 0.58, -0.1, 0.15)
  },

  angel(ctx, look) {
    const { k, wag, ink } = look
    const s = wag * 0.12
    lit(ctx, forkedTail(k, -0.52, wag, 0.5, 0.34), ink, 0.5)
    for (const up of [-1, 1]) {
      lit(ctx, new Pen(k).m(0.2, 0.52 * up).q(-0.2, 1.15 * up, -0.85 + s, 1.4 * up).q(-0.45, 0.8 * up, -0.4, 0.3 * up).z(), ink, 0.5, 0.2)
    }
    const body = new Pen(k).m(0.88, 0.02).q(0.45, -0.5, 0, -0.62).q(-0.4, -0.42, -0.6, 0).q(-0.4, 0.42, 0, 0.62).q(0.45, 0.5, 0.88, 0.02).z()
    lit(ctx, body, ink)
    inside(ctx, body, () => {
      ctx.fillStyle = INK.lilac
      for (const x of [0.2, -0.22]) ctx.fillRect(x * k, -k, 0.13 * k, k * 2)
    })
    face(ctx, look, 0.5, -0.08, 0.11, [0.68, 0.12])
  },

  koi(ctx, look) {
    const { k, wag, ink } = look
    const s = wag * 0.2
    lit(ctx, new Pen(k).m(-0.62, -0.08).q(-0.95, -0.15 + s, -1.32, -0.46 + s).q(-1.08, s, -1.28, 0.42 + s).q(-0.95, 0.18 + s, -0.62, 0.1).z(), ink, 0.6, 0.22)
    lit(ctx, new Pen(k).m(0.25, -0.38).q(0, -0.72, -0.35, -0.62).q(-0.3, -0.4, -0.35, -0.26).z(), ink, 0.5, 0.2)
    const body = new Pen(k).m(1, 0.04).b(0.75, -0.42, 0.1, -0.52, -0.7, -0.1).l(-0.7, 0.12).b(0.1, 0.5, 0.75, 0.44, 1, 0.04).z()
    lit(ctx, body, ink)
    inside(ctx, body, () => {
      ctx.fillStyle = INK.ice
      ctx.globalAlpha *= 0.85
      ctx.fill(new Pen(k).o(0.2, -0.24, 0.26, 0.2).o(-0.36, 0.06, 0.2, 0.16).path)
      ctx.fillStyle = INK.hot
      ctx.fill(new Pen(k).o(-0.08, -0.06, 0.17, 0.13).o(0.42, 0.22, 0.12, 0.09).path)
    })
    lit(ctx, new Pen(k).m(0.3, 0.3).q(0.1, 0.62 + s, -0.16, 0.6 + s).q(0, 0.42, 0.05, 0.32).z(), ink, 0.45, 0.2)
    // Whiskers.
    neon(ctx, new Pen(k).m(0.94, 0.14).q(1, 0.32, 0.86, 0.42 + s * 0.3).path, ink, 0.35)
    face(ctx, look, 0.66, -0.08, 0.085, [0.86, 0.12])
  },

  puffer(ctx, look) {
    const { k, wag, ink, hooked } = look
    const r = hooked ? 0.86 : 0.62
    lit(ctx, forkedTail(k, -r + 0.05, wag, 0.36, 0.24), ink, 0.5)
    const spikes = new Pen(k)
    const reach = r + (hooked ? 0.26 : 0.12)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.2
      if (Math.cos(a) > 0.86) continue
      spikes.m(Math.cos(a) * r, Math.sin(a) * r).l(Math.cos(a) * reach, Math.sin(a) * reach)
    }
    neon(ctx, spikes.path, INK.peach, 0.5)
    lit(ctx, new Pen(k).o(0, 0, r, r * 0.92), ink)
    inside(ctx, new Pen(k).o(0, 0, r, r * 0.92), () => {
      ctx.fillStyle = INK.ice
      ctx.globalAlpha *= 0.4
      ctx.fill(new Pen(k).o(0.05, r * 0.75, r * 0.85, r * 0.5).path)
    })
    const flap = wag * 0.1
    lit(ctx, new Pen(k).m(-0.08, 0.05).q(-0.3, -0.12 + flap, -0.4, 0.06 + flap).q(-0.3, 0.26 + flap, -0.08, 0.18).z(), INK.peach, 0.4, 0.3)
    face(ctx, look, r * 0.55, -0.16, 0.13)
    // Lips.
    ctx.fillStyle = INK.hot
    ctx.fill(new Pen(k).o(r * 0.98, 0.08, 0.06, 0.1).path)
  },

  ray(ctx, look) {
    const { k, wag, ink } = look
    const w = 0.7 + 0.16 * wag
    neon(ctx, new Pen(k).m(-0.55, 0).q(-0.95, 0.12 * wag, -1.5, -0.14 * wag).path, ink, 0.6)
    const body = new Pen(k).m(0.95, 0).q(0.55, -0.2, 0.05 - 0.12 * wag, -w).q(-0.14, -0.3, -0.62, 0).q(-0.14, 0.3, 0.05 - 0.12 * wag, w).q(0.55, 0.2, 0.95, 0).z()
    lit(ctx, body, ink, 0.8)
    inside(ctx, body, () => {
      const lasers = new Pen(k)
      for (const x of [-0.24, -0.02, 0.2]) lasers.m(x - 0.1, -0.8).q(x + 0.1, 0, x - 0.1, 0.8)
      neon(ctx, lasers.path, INK.aqua, 0.6, 0.8)
    })
    face(ctx, look, 0.52, -0.13, 0.055)
    face(ctx, { ...look, pity: 0 }, 0.52, 0.13, 0.055)
  },

  lantern(ctx, look) {
    const { k, wag, ink, phase } = look
    lit(ctx, forkedTail(k, -0.58, wag, 0.4, 0.3), ink, 0.5)
    lit(ctx, new Pen(k).m(0.8, -0.14).b(0.62, -0.78, -0.22, -0.8, -0.64, -0.08).l(-0.64, 0.12).b(-0.24, 0.8, 0.52, 0.8, 0.86, 0.42).l(0.3, 0.14).z(), ink, 0.75, 0.26)
    ctx.fillStyle = INK.ice
    const teeth = new Pen(k)
    for (const [x, y] of [[0.68, -0.08], [0.54, -0.01], [0.42, 0.06]]) teeth.m(x - 0.06, y).l(x + 0.05, y - 0.04).l(x + 0.02, y + 0.15).z()
    for (const [x, y] of [[0.76, 0.36], [0.6, 0.28], [0.46, 0.21]]) teeth.m(x - 0.06, y - 0.03).l(x + 0.05, y + 0.02).l(x, y - 0.14).z()
    ctx.fill(teeth.path)
    // The light it left on.
    const bob = Math.sin(phase * 0.7) * 0.07
    neon(ctx, new Pen(k).m(0.08, -0.6).q(0.4, -1.3, 1.02, -0.92 + bob).path, ink, 0.45)
    const lx = 1.04 * k
    const ly = (-0.84 + bob) * k
    const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, k * 1.5)
    glow.addColorStop(0, 'rgba(255, 251, 150, 0.6)')
    glow.addColorStop(1, 'rgba(5, 255, 161, 0)')
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = glow
    ctx.fillRect(lx - k * 1.5, ly - k * 1.5, k * 3, k * 3)
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = INK.sun
    ctx.fill(new Pen(k).o(1.04, -0.84 + bob, 0.1).path)
    face(ctx, look, 0.36, -0.3, 0.1)
  },

  sword(ctx, look) {
    const { k, wag, ink } = look
    const s = wag * 0.14
    lit(ctx, new Pen(k).m(-0.7, 0).l(-1.05, -0.46 + s).q(-0.84, s, -1.05, 0.46 + s).z(), ink, 0.7)
    const sail = new Pen(k).m(0.36, -0.14).q(0.22, -0.72, -0.14, -0.66).q(-0.4, -0.5, -0.5, -0.06).z()
    lit(ctx, sail, INK.aqua, 0.6, 0.2)
    inside(ctx, sail, () => {
      // Its own little sunset.
      ;[INK.sun, INK.peach, INK.pink, INK.lilac].forEach((c, i) => {
        ctx.fillStyle = c
        ctx.fillRect(-k, (-0.62 + i * 0.13) * k, k * 2, (0.085 - i * 0.012) * k)
      })
    })
    lit(ctx, new Pen(k).m(1.2, 0.01).l(0.66, -0.07).b(0.4, -0.26, -0.2, -0.22, -0.74, -0.04).l(-0.74, 0.05).b(-0.2, 0.22, 0.4, 0.2, 0.66, 0.06).z(), ink, 0.75)
    neon(ctx, new Pen(k).m(0.42, 0.05).l(-0.66, 0.01).path, INK.aqua, 0.5)
    face(ctx, look, 0.52, -0.04, 0.05)
  },

  tape(ctx, look) {
    const { k, phase, ink, pity } = look
    ctx.rotate(Math.sin(phase * 0.4) * 0.25)
    const shell = new Pen(k).m(-1, -0.6).l(1, -0.6).l(1, 0.6).l(-1, 0.6).z()
    lit(ctx, shell, ink, 0.5, 0.1)
    ctx.fillStyle = INK.hot
    ctx.fillRect(-0.84 * k, -0.5 * k, 1.68 * k, 0.22 * k)
    ctx.fillStyle = INK.aqua
    ctx.fillRect(-0.84 * k, -0.24 * k, 1.68 * k, 0.08 * k)
    const reels = new Pen(k)
    for (const x of [-0.42, 0.42]) {
      reels.o(x, 0.2, 0.24)
      for (let i = 0; i < 3; i++) {
        const a = phase * 0.5 + (i / 3) * Math.PI
        reels.m(x - Math.cos(a) * 0.12, 0.2 - Math.sin(a) * 0.12).l(x + Math.cos(a) * 0.12, 0.2 + Math.sin(a) * 0.12)
      }
    }
    neon(ctx, reels.path, ink, 0.4)
    // Two reels and a brow is already a face.
    if (pity > 0) neon(ctx, new Pen(k).m(-0.66, -0.02).l(-0.24, -0.12).m(0.66, -0.02).l(0.24, -0.12).path, ink, 0.4)
  },

  bust(ctx, look) {
    const { k, ink, pity, phase } = look
    // Badly tracked, like everything down here: a second of it in aqua, a second in pink.
    const slip = Math.sin(phase * 3) > 0.9 ? 0.12 : 0.035
    const shape = () =>
      new Pen(k)
        .m(-0.78, 1).q(-0.72, 0.5, -0.24, 0.42).l(-0.2, 0.16).q(-0.46, -0.06, -0.42, -0.4).q(-0.4, -0.98, 0.06, -0.98)
        .q(0.46, -0.96, 0.44, -0.5).l(0.42, -0.34).l(0.56, -0.14).l(0.42, -0.08).l(0.4, 0.1).q(0.34, 0.24, 0.2, 0.2).l(0.24, 0.42)
        .q(0.72, 0.5, 0.78, 1).z()
    ctx.save()
    ctx.translate(-slip * k, 0)
    neon(ctx, shape().path, INK.aqua, 0.5, 0.7)
    ctx.translate(slip * 2 * k, 0)
    neon(ctx, shape().path, INK.pink, 0.5, 0.7)
    ctx.restore()
    lit(ctx, shape(), ink, 0.5, 0.55)
    const curls = new Pen(k)
    for (const [x, y] of [[-0.34, -0.5], [-0.3, -0.74], [-0.08, -0.9], [0.18, -0.88], [0.36, -0.7], [-0.36, -0.26]]) curls.o(x, y, 0.13)
    neon(ctx, curls.path, ink, 0.35)
    neon(ctx, new Pen(k).m(0.14, -0.36).q(0.24, -0.3, 0.34, -0.36).m(0.3, 0.02).l(0.4, 0.01).path, ink, 0.4)
    if (pity > 0) neon(ctx, new Pen(k).m(0.12, -0.46).l(0.32, -0.56).path, ink, 0.4)
  },
}

/** Not for catching. `lit up` for a moment after it has stung something. */
export function drawJelly(ctx: CanvasRenderingContext2D, x: number, y: number, phase: number, spent: number) {
  const squeeze = Math.sin(phase) * 0.12
  const k = 9
  const ink = spent > 0 ? INK.sun : INK.hot
  ctx.save()
  ctx.translate(x, y)
  ctx.globalAlpha = spent > 0 && spent < 2.2 ? 0.45 : 0.9
  const arms = new Pen(k)
  for (const at of [-0.6, -0.25, 0.1, 0.45]) {
    arms.m(at, 0.1)
    for (let i = 1; i <= 4; i++) arms.l(at + Math.sin(phase * 1.3 + i * 1.2 + at * 3) * 0.14, 0.1 + i * 0.34)
  }
  neon(ctx, arms.path, INK.lilac, 0.45)
  const w = 0.9 + squeeze
  lit(ctx, new Pen(k).m(-w, 0.14).b(-w, -1 + squeeze, w, -1 + squeeze, w, 0.14).q(w * 0.5, 0.32, 0, 0.14).q(-w * 0.5, 0.32, -w, 0.14).z(), ink, 0.6, 0.28)
  ctx.restore()
}
