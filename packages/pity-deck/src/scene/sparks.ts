import { INK } from '../art/ink'

/**
 * What flies off when something lands: triangles and squares for a hit,
 * hearts for pity. Its canvas lies over the table and lets every touch
 * through, and it only runs while something is in the air.
 */
export type SparkKind = 'hit' | 'guard' | 'zap' | 'love' | 'gift'

export interface Sparks {
  burst(x: number, y: number, kind: SparkKind, count: number): void
  dispose(): void
}

interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  turn: number
  spin: number
  size: number
  life: number
  color: string
  shape: 'tri' | 'box' | 'heart'
}

const COLORS: Record<SparkKind, readonly string[]> = {
  hit: [INK.magenta, INK.butter, INK.coral, '#ffffff'],
  guard: [INK.aqua, INK.pearl],
  zap: [INK.mint, INK.aqua, '#ffffff'],
  love: [INK.magenta, '#ff9bd0', INK.pearl],
  gift: [INK.butter, INK.magenta, INK.aqua, INK.mint, INK.violet],
}

const HEART = 'M0 6C-9 0-7-7-3-7-1-7 0-5 0-4 0-5 1-7 3-7 7-7 9 0 0 6Z'

export function startSparks(canvas: HTMLCanvasElement): Sparks {
  const ctx = canvas.getContext('2d')
  if (!ctx) return { burst() {}, dispose() {} }
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
  const heart = new Path2D(HEART)
  let bits: Bit[] = []
  let frame = 0
  let last = 0

  const fit = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(canvas.clientWidth * ratio)
    canvas.height = Math.round(canvas.clientHeight * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  }
  const watch = new ResizeObserver(fit)
  watch.observe(canvas)

  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight)
    bits = bits.filter((bit) => (bit.life -= dt) > 0)
    for (const bit of bits) {
      bit.vy += (bit.shape === 'heart' ? -60 : 620) * dt
      bit.vx *= 1 - 1.6 * dt
      bit.x += bit.vx * dt
      bit.y += bit.vy * dt
      bit.turn += bit.spin * dt
      ctx.save()
      ctx.translate(bit.x, bit.y)
      if (bit.shape !== 'heart') ctx.rotate(bit.turn)
      ctx.globalAlpha = Math.min(1, bit.life * 2.4)
      ctx.fillStyle = bit.color
      if (bit.shape === 'heart') {
        ctx.scale(bit.size / 8, bit.size / 8)
        ctx.fill(heart)
      } else if (bit.shape === 'box') ctx.fillRect(-bit.size / 2, -bit.size / 2, bit.size, bit.size)
      else {
        ctx.beginPath()
        ctx.moveTo(0, -bit.size * 0.7)
        ctx.lineTo(bit.size * 0.62, bit.size * 0.5)
        ctx.lineTo(-bit.size * 0.62, bit.size * 0.5)
        ctx.fill()
      }
      ctx.restore()
    }
    frame = bits.length > 0 ? requestAnimationFrame(loop) : 0
  }

  return {
    burst(x, y, kind, count) {
      if (calm.matches) return
      const soft = kind === 'love'
      for (let i = 0; i < Math.min(count, 60); i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = (soft ? 40 : 130) + Math.random() * (soft ? 90 : 330)
        bits.push({
          x: x + (Math.random() - 0.5) * 40,
          y: y + (Math.random() - 0.5) * 40,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (soft ? 40 : 150),
          turn: angle,
          spin: (Math.random() - 0.5) * 14,
          size: 5 + Math.random() * 9,
          life: 0.5 + Math.random() * (soft ? 1.1 : 0.6),
          color: COLORS[kind][Math.floor(Math.random() * COLORS[kind].length)],
          shape: soft ? 'heart' : Math.random() < 0.5 ? 'tri' : 'box',
        })
      }
      if (!frame) {
        last = performance.now()
        frame = requestAnimationFrame(loop)
      }
    },
    dispose() {
      cancelAnimationFrame(frame)
      watch.disconnect()
      bits = []
    },
  }
}
