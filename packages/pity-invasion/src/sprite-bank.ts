import { HUE_STEPS } from './palette'
import { ALIEN, KINDS, PRISM, SHIP, heightOf, widthOf, type Bitmap, type Kind } from './sprites'

/**
 * Every sprite, glowing, baked once per hue.
 *
 * A canvas glow (`shadowBlur`) is the expensive part of drawing, and
 * forty-five aliens each asking for one every frame is a phone running hot.
 * So each picture is painted ahead of time onto its own little canvas, at the
 * screen's resolution, in each of `HUE_STEPS` hues with its glow already in
 * it - and a frame is forty-five `drawImage`s of the right one.
 *
 * Rebaked only when the board's scale changes enough to blur them.
 */

/** Field units of air round each sprite for its glow to spill into. */
export const PAD = 3

export interface Baked {
  canvas: HTMLCanvasElement
  w: number
  h: number
}

export interface Bank {
  /** Pixels per field unit it was baked at. */
  k: number
  alien: Record<Kind, [Baked[], Baked[]]>
  prism: Baked[]
  ship: Baked
}

function bake(art: Bitmap, k: number, hue: number | 'ship'): Baked {
  const w = widthOf(art)
  const h = heightOf(art)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil((w + PAD * 2) * k)
  canvas.height = Math.ceil((h + PAD * 2) * k)
  const ctx = canvas.getContext('2d')!
  ctx.scale(k, k)
  ctx.translate(PAD, PAD)

  const face = ctx.createLinearGradient(0, 0, w * 0.4, h)
  let glow: string
  if (hue === 'ship') {
    face.addColorStop(0, '#ffffff')
    face.addColorStop(0.5, '#9ff4ff')
    face.addColorStop(1, '#ff7ae0')
    glow = 'rgba(54, 230, 255, 0.9)'
  } else {
    // Foil: the face runs a third of the way round the wheel from top to bottom.
    face.addColorStop(0, `hsl(${hue}, 100%, 86%)`)
    face.addColorStop(0.45, `hsl(${hue + 40}, 100%, 66%)`)
    face.addColorStop(1, `hsl(${hue + 110}, 100%, 60%)`)
    glow = `hsla(${hue + 30}, 100%, 60%, 0.95)`
  }

  const lit = () => {
    ctx.beginPath()
    art.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] === '#') ctx.rect(x, y, 1.02, 1.02)
    })
  }

  // A dark rim first, a little bigger than the art: without it an alien
  // marching in front of the sun is a pale smudge on a pale disc.
  ctx.fillStyle = 'rgba(12, 3, 34, 0.85)'
  ctx.beginPath()
  art.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === '#') ctx.rect(x - 0.5, y - 0.5, 2.02, 2.02)
  })
  ctx.fill()

  ctx.shadowColor = glow
  ctx.shadowBlur = 2 * k
  ctx.fillStyle = face
  lit()
  ctx.fill()
  // Twice: once to throw the glow, once crisp on top of it.
  ctx.shadowBlur = 0
  lit()
  ctx.fill()
  return { canvas, w: w + PAD * 2, h: h + PAD * 2 }
}

const hues = () => Array.from({ length: HUE_STEPS }, (_, i) => (i * 360) / HUE_STEPS)

export function makeBank(k: number): Bank {
  const alien = {} as Bank['alien']
  for (const kind of KINDS) {
    alien[kind] = [hues().map(h => bake(ALIEN[kind][0], k, h)), hues().map(h => bake(ALIEN[kind][1], k, h))]
  }
  return { k, alien, prism: hues().map(h => bake(PRISM, k, h)), ship: bake(SHIP, k, 'ship') }
}

/** The pixels-per-unit worth baking at for a board drawn at `s` CSS px on a `dpr` screen. */
export const bankScale = (s: number, dpr: number) => Math.max(2, Math.min(10, Math.ceil(s * dpr)))

export const hueIndex = (hue: number) => Math.round((hue / 360) * HUE_STEPS) % HUE_STEPS
